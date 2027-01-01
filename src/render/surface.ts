import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { SHADE, SHADE_FEET, shadeEnv } from './shade';
import { rng } from './textures';

/* What the underworld is made of. Every surface is painted once, on the graphics chip, into one stack of tiles: colour and
   height in the first, slope and hollows in the second. Because all scenery shares the stack, a whole stretch of road can
   be a single mesh. 64 texels to a unit, a little finer than the Merchant's own pixels (37). */

export const SKINS = ['flag', 'dirt', 'moss', 'rock', 'ashlar', 'wood', 'bark', 'bone', 'iron', 'roof', 'wax', 'cloth', 'coin', 'ring', 'cap', 'books', 'plaster', 'carved', 'block', 'setts', 'glass'] as const;
/** How many of them the road needs. The rest dress a city, and are only painted when one is asked for. */
const ROAD = 16;
export type Skin = (typeof SKINS)[number];
export const layer = (s: Skin) => SKINS.indexOf(s);
/** One tile covers this many units. */
export const TILE = 8;
const SIZE = 512;
/** How strongly each surface shines when light grazes it. */
const GLOSS = [0.5, 0.15, 0.12, 0.35, 0.35, 0.25, 0.2, 0.45, 0.95, 0.4, 0.7, 0.05, 1, 0.55, 0.6, 0.2, 0.18, 0.34, 0.34, 0.36, 0.9];
/** How deep its relief is. */
const RELIEF = [4.5, 5, 5, 5, 6, 3.5, 7, 3, 3, 6, 4, 2.5, 6, 5, 4, 5, 3, 2.5, 4, 4, 1];

const PAINT = /* glsl */ `
varying vec2 v;uniform int which;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
// everything repeats every 'r' cells, so that the tiles meet
float ns(vec2 p,vec2 r){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 a=mod(i,r),b=mod(i+1.,r);return mix(mix(h1(a),h1(vec2(b.x,a.y)),f.x),mix(h1(vec2(a.x,b.y)),h1(b),f.x),f.y);}
float fb(vec2 p,vec2 r){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*ns(p,r);p=p*2.+0.;r*=2.;a*=.5;}return s/.97;}
// nearest and second nearest seed, and which seed it was
vec4 cell(vec2 p,vec2 r,float j){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;vec2 id=vec2(0.);
  for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),k=mod(i+g,r);vec2 d=g+.5+(h2(k)-.5)*j-f;float q=length(d);if(q<a){b=a;a=q;id=k;}else if(q<b)b=q;}
  return vec4(a,b,id);}
// courses of blocks: distance to the nearest joint, and a number for the block
vec3 course(vec2 p,float rows,float wide,float wob){float y=p.y*rows,r=floor(y);float n=wide+floor(h1(vec2(r,7.))*1.99);float x=p.x*n+h1(vec2(r,3.));float c=floor(x);float w=h1(vec2(mod(c,n),r));
  float fx=fract(x),cut=.0;float dx=min(fx,1.-fx)/n,dy=min(fract(y),1.-fract(y))/rows;return vec3(min(dx,dy)*8.,h1(vec2(mod(c,n)+r*17.,5.)),dy*8.);}
float crack(vec2 p,vec2 r,float w){float n=abs(fb(p,r)-.5);return smoothstep(0.,w,n);}
void main(){
  vec2 p=v,t=v*512.;float H=.5,L=.5,W=.0;vec3 C=vec3(1.);
  float n1=fb(p*8.,vec2(8.)),n2=fb(p*32.+3.,vec2(32.)),g=h1(floor(t));
  if(which==0){ // worn flagstones, none of them level
    vec2 q=p+(vec2(ns(p*24.,vec2(24.)),ns(p*24.+9.,vec2(24.)))-.5)*.006;vec3 c=course(q+vec2(0.,.022*sin(p.y*18.85)),10.,7.,0.);
    float chip=(n2-.5)*.09,e=smoothstep(.006,.055+chip*.6,c.x+chip*.35);float cr=c.y>.62?crack(p*12.+c.y*7.,vec2(12.),.02):1.;
    float pit=smoothstep(.70,.80,fb(p*64.,vec2(64.)));
    H=e*(.62+.22*c.y+(n1-.5)*.25+(n2-.5)*.2)*mix(.5,1.,cr)-pit*.10;L=mix(.16,.46+.24*c.y+(n2-.5)*.34+(n1-.5)*.2,e)*mix(.55,1.,cr)-pit*.13+(g-.5)*.05;
    L+=.13*smoothstep(.05,.09,c.x)*(1.-smoothstep(.10,.17,c.x))*step(.47,n2);W=.5-c.y;
    // now and then one is stamped, so nobody can say they were not told
    if(c.y>.965){float a=abs(length(fract(p*vec2(9.,11.))-.5)-.28);H-=.2*step(a,.035);L-=.16*step(a,.035);}
  }else if(which==1){ // packed dirt and what has been trodden into it
    vec4 c=cell(p*40.,vec2(40.),.9),b=cell(p*17.+4.,vec2(17.),.8);float s=h1(c.zw+3.),st=step(.60,s)*smoothstep(.42,.26,c.x/(.5+.7*s)),bs=step(.86,h1(b.zw))*smoothstep(.36,.24,b.x);
    H=n1*.4+n2*.3+st*.25*s+bs*.5;L=.36+(n1-.5)*.4+(n2-.5)*.4+st*(.10+.22*s)+bs*.2+(g-.5)*.08;W=.35-st*.5-bs*.6;
  }else if(which==2){ // moss, litter, small damp things
    vec4 c=cell(p*52.+n1*1.5,vec2(52.),1.),d=cell(p*15.,vec2(15.),1.);float dome=1.-c.x*1.1,big=1.-d.x;
    H=dome*.4+big*.45+n1*.3;L=.22+dome*.30+big*.18+(n1-.5)*.45+(g-.5)*.10;W=(n1-.5)*1.2;
    float leaf=step(.90,h1(c.zw))*step(c.x,.42);L=mix(L,.62,leaf*.6);W+=leaf*1.2;
  }else if(which==3){ // living rock, split along its beds
    vec2 q=p+vec2(0.,(fb(p*4.,vec2(4.))-.5)*.16);vec4 c=cell(q*vec2(7.,13.)+vec2(n1*.5,0.),vec2(7.,13.),.9),d=cell(q*vec2(19.,34.),vec2(19.,34.),.95);float e=smoothstep(.02,.22,c.y-c.x),e2=smoothstep(.0,.25,d.y-d.x);
    float id=h1(c.zw);H=e*(.35+.5*id)+e2*.16+(n2-.5)*.28;L=.24+e*(.13+.18*id)+e2*.09+(n2-.5)*.40+(n1-.5)*.2+(g-.5)*.05;W=(id-.5)*.6;
  }else if(which==4){ // dressed masonry
    vec2 q=p+(vec2(ns(p*20.,vec2(20.)),ns(p*20.+5.,vec2(20.)))-.5)*.004;vec3 c=course(q,16.,8.,0.);float chip=(n2-.5)*.10,e=smoothstep(.01,.075+chip*.8,c.x+chip*.3);
    float stain=fb(p*vec2(24.,3.),vec2(24.,3.));H=e*(.7+.2*c.y)+(n2-.5)*.22;L=mix(.15,.44+.2*c.y,e)+(n2-.5)*.34+(n1-.5)*.18-smoothstep(.5,.8,stain)*.16+(g-.5)*.04;
    L+=.15*smoothstep(.06,.10,c.x)*(1.-smoothstep(.10,.17,c.x))*step(.42,n2);W=.4-c.y+(n1-.5);
  }else if(which==5){ // boards, grain running along u
    float r=floor(p.y*24.),f=fract(p.y*24.),s=h1(vec2(r,1.));float gr=fb(vec2(p.x*6.+s*6.,p.y*96.),vec2(6.,96.)),fine=ns(vec2(p.x*24.,p.y*256.),vec2(24.,256.));
    float e=smoothstep(.0,.12,min(f,1.-f)),j=abs(fract(p.x*2.+s)-.5)*4.;float je=smoothstep(.0,.03,j);vec2 k=(vec2(fract(p.x*4.+s*3.),f)-.5)*vec2(48.,8.)/6.;float knot=step(.6,h1(vec2(r,floor(p.x*4.+s*3.))))*smoothstep(1.,.3,length(k));
    H=e*je*(.6+.25*s)+(gr-.5)*.5+(fine-.5)*.12-knot*.2;L=.40+(s-.5)*.26+(gr-.5)*.55+(fine-.5)*.22-knot*.18;L*=mix(.35,1.,e*je);
    float nail=smoothstep(.10,.06,length(vec2((j-.22)*2.,f-.5)*vec2(1.,.6)));L=mix(L,.75,nail*.7);H+=nail*.2;W=s-.4;
  }else if(which==6){ // bark, ridges running along v
    float w=(fb(p*vec2(10.,5.),vec2(10.,5.))-.5)*.10;vec4 c=cell((p+vec2(w,0.))*vec2(30.,7.),vec2(30.,7.),.9);float e=smoothstep(.0,.34,c.y-c.x);float f=fb(vec2(p.x*80.,p.y*14.),vec2(80.,14.));
    H=e*.7+f*.35;L=.12+e*(.26+.18*h1(c.zw))+(f-.5)*.45+(n1-.5)*.25;W=(n1-.5)*1.4;
  }else if(which==7){ // old bone
    float cr=crack(p*vec2(18.,8.),vec2(18.,8.),.012),pit=smoothstep(.66,.78,fb(p*48.,vec2(48.)));H=.6+(n2-.5)*.2-pit*.25;H*=mix(.7,1.,cr);L=.64+(n1-.5)*.34+(n2-.5)*.22-pit*.28;L*=mix(.6,1.,cr);W=.3+(n1-.5);
  }else if(which==8){ // iron that somebody hit until it agreed
    vec4 c=cell(p*30.,vec2(30.),.8);float rust=smoothstep(.50,.72,n1+(n2-.5)*.5);H=.5+c.x*.35+rust*n2*.5;L=.34+c.x*.26+(n2-.5)*.18+(g-.5)*.05;L=mix(L,.36+(n2-.5)*.6,rust);C=mix(vec3(.94,.98,1.08),vec3(1.35,.86,.60),rust);
  }else if(which==9){ // shingles
    float y=p.y*20.,r=floor(y),x=p.x*20.+mod(r,2.)*.5,c=mod(floor(x),20.),s=h1(vec2(c,r));float f=fract(y),fx=fract(x)-.5;float edge=min(.5-abs(fx),1.)*2.;float lip=smoothstep(.0,.14,f-.10*s);
    H=(1.-f)*.55+.3*s*lip+(n2-.5)*.2;H*=smoothstep(.0,.14,edge);L=(.28+.26*s+(1.-f)*.18+(n2-.5)*.34)*mix(.4,1.,lip*smoothstep(.0,.12,edge));W=s-.5;
  }else if(which==10){ // wax and falling water: long smooth runs
    float d=fb(vec2(p.x*40.,p.y*4.),vec2(40.,4.));H=d*.8;L=.52+(d-.5)*.7+(n2-.5)*.08;W=.2;
  }else if(which==11){ // cloth
    float a=sin(v.x*512.*3.1416*.5)*.5+.5,b=sin(v.y*512.*3.1416*.5)*.5+.5,f=fb(vec2(p.x*14.,p.y*3.),vec2(14.,3.));H=f*.9+(a*b)*.12;L=.40+(f-.5)*.6+(mod(floor(t.x)+floor(t.y),2.)-.5)*.10+(n2-.5)*.22;W=(n1-.5)*.8;
  }else if(which==12){ // money, mostly
    H=0.;L=.18;for(int k=0;k<3;k++){float s=float(k);vec4 c=cell(p*(30.)+s*7.3,vec2(30.),.9);float r=.52,d=c.x/r;if(d<1.){float id=h1(c.zw+s);float rim=smoothstep(.70,.80,d);H=.3+s*.22+rim*.12+id*.1;L=.34+id*.34+rim*.20-smoothstep(.92,1.,d)*.4+step(abs(d-.3),.12)*.14;}}
    C=vec3(1.18,.98,.58);
  }else if(which==13){ // the round floor a boss is owed
    vec2 q=(p-.5)*2.;float R=length(q)+(n1-.5)*.012,a=atan(q.y,q.x)/6.28318+.5;float k=R*6.2,i=floor(k),m=i<1.?1.:5.+i*4.;float x=a*m+h1(vec2(i,2.)),id=h1(vec2(mod(floor(x),m),i+4.));
    float d=min(min(fract(k),1.-fract(k))*.7,i<1.?1.:min(fract(x),1.-fract(x))*6.283*R/m*4.4);float chip=(n2-.5)*.14,e=smoothstep(.012,.065,d+chip*.3);float cr=id>.6?crack(p*10.+id*5.,vec2(10.),.022):1.;
    H=e*(.62+.2*id)*mix(.6,1.,cr)+(n2-.5)*.2;L=mix(.21,.40+.2*id+(n2-.5)*.34,e)*mix(.6,1.,cr)+(g-.5)*.05;W=.3-id;
    float gold=max(step(abs(R-.60),.008),step(abs(R-.655),.005));float sp=step(min(abs(q.x),abs(q.y)),.007)*step(abs(R-.63),.11);float tick=step(abs(R-.628),.018)*step(abs(fract(a*48.)-.5),.06);
    // the scales, set into the middle where the blood runs
    vec2 s=vec2(abs(q.x),q.y);float beam=step(abs(s.y-.17),.008)*step(s.x,.23),mast=step(s.x,.008)*step(abs(s.y),.22),pan=step(abs(length(s-vec2(.23,-.02))-.085),.007)*step(s.y,-.02),str=step(abs((s.x-.23)*2.3)-(.17-s.y),.012)*step(-.012,abs((s.x-.23)*2.3)-(.17-s.y))*step(-.02,s.y)*step(s.y,.17),foot=step(abs(s.y+.22),.01)*step(s.x,.08);
    gold=clamp(gold+sp+tick+beam+mast+pan+str+foot,0.,1.)*step(.33,n2);H=mix(H,.5,gold);L=mix(L,.66+(n2-.5)*.4,gold);C=mix(C,vec3(1.35,.92,.45),gold);
  }else if(which==14){ // the skin of a mushroom
    vec4 c=cell(p*20.,vec2(20.),1.);float sp=step(.55,h1(c.zw))*smoothstep(.34,.22,c.x);H=.4+sp*.35+(n2-.5)*.2;L=.40+(n1-.5)*.4+(n2-.5)*.22+sp*.34;W=(n1-.5)*.8-sp*.3;
  }else if(which==16){ // old plaster, and the brick it was hiding
    float stain=fb(p*vec2(28.,3.),vec2(28.,3.)),m=fb(p*5.+1.7,vec2(5.))+(n2-.5)*.16+(fb(p*18.,vec2(18.))-.5)*.14,bare=smoothstep(.635,.645,m),lip=smoothstep(.615,.635,m)*(1.-bare);
    vec3 c=course(p+vec2(ns(p*40.,vec2(40.))-.5)*.002,44.,22.,0.);float e=smoothstep(.006,.022,c.x);float hair=mix(1.,crack(p*6.+3.,vec2(6.),.010),step(.52,n1));
    L=.60+(n1-.5)*.20+(n2-.5)*.08-smoothstep(.48,.8,stain)*.17+lip*.12;L*=mix(.72,1.,hair);H=.75+lip*.1-(1.-hair)*.1;
    L=mix(L,mix(.16,.30+.20*c.y+(n2-.5)*.12,e),bare);H=mix(H,e*.45,bare);C=mix(vec3(1.),vec3(1.30,.84,.66),bare*e);W=(n1-.5)*.7*(1.-bare);
  }else if(which==17){ // pale stone, carved, and rained on by the ceiling
    float stain=fb(p*vec2(36.,5.),vec2(36.,5.)),pit=smoothstep(.72,.8,fb(p*56.,vec2(56.)));L=.64+(n1-.5)*.12+(n2-.5)*.07-smoothstep(.52,.8,stain)*.14-pit*.07;H=.7+(n2-.5)*.14-pit*.2;W=(n1-.5)*.3;
  }else if(which==18){ // big squared blocks, laid close
    vec2 q=p+(vec2(ns(p*18.,vec2(18.)),ns(p*18.+5.,vec2(18.)))-.5)*.0015;vec3 c=course(q,12.,5.,0.);float e=smoothstep(.004,.020,c.x),chip=smoothstep(.62,.72,n2)*(1.-smoothstep(.02,.07,c.x));e*=1.-chip*.7;
    float stain=fb(p*vec2(30.,3.),vec2(30.,3.));L=mix(.24,.47+.15*c.y+(n2-.5)*.14+(n1-.5)*.18,e)-smoothstep(.5,.8,stain)*.14+.07*smoothstep(.02,.035,c.x)*(1.-smoothstep(.035,.06,c.x));H=e*(.7+.08*c.y)+(n2-.5)*.1;W=.35-c.y*.7+(n1-.5)*.5;
  }else if(which==19){ // small stones laid in arcs, the way a street is
    float fx=fract(p.x*7.)-.5,y=p.y*36.+fx*fx*7.,r=floor(y),x=p.x*42.+mod(r,2.)*.5+(h1(vec2(mod(r,36.),2.))-.5)*.3;vec2 id=vec2(mod(floor(x),42.),mod(r,36.));float s=h1(id),dx=min(fract(x),1.-fract(x)),dy=min(fract(y),1.-fract(y));
    float d=min(dx,dy)-smoothstep(.0,.25,.25-dx)*smoothstep(.0,.25,.25-dy)*.09,e=smoothstep(.05,.13,d+(n2-.5)*.05);float worn=smoothstep(.42,.62,n1);
    L=mix(.15,.34+.24*s+worn*.08+(n2-.5)*.06,e);H=e*(.6+.25*s)+smoothstep(.1,.4,d)*.2;W=.5-s;C=mix(vec3(.86,.98,.84),vec3(1.),e);
  }else if(which==20){ // eight windows, each with somebody's room behind it
    vec2 q=p*vec2(4.,2.),i=floor(q),u=fract(q);float k=i.x+i.y*4.,s=h1(i+3.);vec2 at=vec2(.5+(s-.5)*.3,.34);float gl=exp(-dot((u-at)*vec2(2.1,2.3),(u-at)*vec2(2.1,2.3)));
    L=.30+.62*gl;C=mix(vec3(1.05,.66,.40),vec3(1.10,1.,.76),gl);
    // what stands in front of the lamp
    float o=0.;vec2 c=u-vec2(.5,0.);
    if(k==0.)o=max(step(length((c-vec2(.05,.20))*vec2(1.,.62)),.085),step(abs(length((c-vec2(.05,.34))*vec2(1.,.7))-.11-.05*sin(atan(c.y-.34,c.x-.05)*7.)),.045)*step(.22,u.y));
    else if(k==1.)o=max(step(length((c-vec2(-.06,.53))*vec2(1.,.62)),.075),step(abs(c.x+.06),.17-.30*max(0.,u.y-.34))*step(u.y,.46));
    else if(k==2.)o=max(max(step(abs(c.x),.016)*step(u.y,.42),step(abs(abs(c.x)-.15),.016)*step(.24,u.y)*step(u.y,.40)),step(abs(u.y-.25),.012)*step(abs(c.x),.16));
    else if(k==3.)o=max(max(step(length((c-vec2(.12,.09))*vec2(1.,.7)),.10),step(length((c-vec2(.06,.19))*vec2(1.,.62)),.055)),step(abs(abs(c.x-.06)-.035),.016)*step(.19,u.y)*step(u.y,.245));
    else if(k==4.)o=step(.04,fract(u.y*5.))*step(fract(u.y*5.),.55+.35*h1(vec2(floor(u.x*17.),floor(u.y*5.))))*step(.25,h1(vec2(floor(u.x*17.),floor(u.y*5.)+9.)))*step(c.x,.12);
    else if(k==5.)o=max(step(abs(length((c-vec2(0.,.52))*vec2(1.,.6))-.12),.012),max(step(length((c-vec2(.01,.47))*vec2(1.,.62)),.045),step(abs(c.x),.007)*step(.66,u.y)));
    L=mix(L,.13+.10*gl,o);
    float w=.13+.10*s;w*=u.y<.36?mix(1.05,.62,u.y/.36):mix(.62,1.35,smoothstep(.36,.95,u.y));float cu=step(.5-abs(c.x),w)*step(k,6.5);L=mix(L,.20+.16*gl+.07*sin(u.x*95.),cu);C=mix(C,s<.5?vec3(1.35,.50,.38):vec3(1.0,.88,.56),cu);
    float val=step(.86-.022*abs(sin(u.x*19.)),u.y)*step(k,6.5);L=mix(L,.22+.04*sin(u.x*70.),val);C=mix(C,vec3(1.35,.62,.36),val);
    float lead=min(min(abs(c.x)-.012,abs(u.y-.30)*.62-.006),abs(u.y-.60)*.62-.006);if(k==7.){vec2 z=fract(vec2(u.x*3.+u.y*3.*1.7,u.x*3.-u.y*3.*1.7));lead=min(min(z.x,1.-z.x),min(z.y,1.-z.y))*.2-.012;C=mix(C,mod(floor(u.x*3.+u.y*5.1)+floor(u.x*3.-u.y*5.1),3.)<1.?vec3(1.2,.6,.4):vec3(.8,1.,.8),.6);}
    L=mix(.07,L,smoothstep(0.,.008,lead));H=.5;
  }else{ // ledgers, shelved by grievance
    float y=p.y*16.,r=floor(y),f=fract(y);float x=p.x*88.,c=floor(x),fx=fract(x),s=h1(vec2(c,r)),tall=.62+.26*s;float gap=step(.93,h1(vec2(floor(p.x*22.),r+9.)));float bk=step(.10,f)*step(f,.10+tall)*(1.-gap);float rn=1.-pow(abs(fx-.5)*2.,3.);
    H=mix(.05,.5+.4*rn,bk);L=mix(.07,.20+.30*s*rn+(n2-.5)*.2,bk);float band=step(abs(f-.28),.03)+step(abs(f-.10-tall*.8),.025);L+=band*bk*.20;C=mix(vec3(1.),s<.33?vec3(1.2,.74,.62):s<.6?vec3(.84,.96,.76):s<.8?vec3(1.12,.94,.70):vec3(.78,.84,.98),bk);
    float bd=step(f,.10);L=mix(L,.36+(n2-.5)*.4,bd);H=mix(H,1.,bd);C=mix(C,vec3(1.2,.95,.75),bd);
  }
  L=clamp(L,.03,.98);
  // a painter's steps rather than a smooth ramp, with cool shadows and warm lights
  float by=fract(dot(mod(floor(t),2.),vec2(.5,.75)))-.375;L=mix(L,floor(L*11.+.5+by*.7)/11.,.75);
  C*=mix(vec3(.90,.97,1.16),vec3(1.09,1.02,.88),smoothstep(.15,.75,L));C*=mix(vec3(1.),W>0.?vec3(1.16,1.02,.82):vec3(.88,1.,1.10),clamp(abs(W),0.,1.)*.55);
  gl_FragColor=vec4(clamp(L*C,0.,1.),clamp(H,0.,1.));
}`;

const SLOPE = /* glsl */ `
varying vec2 v;uniform sampler2DArray src;uniform int which;uniform float relief;
float h(vec2 o){return texture(src,vec3(fract(v+o/512.),float(which))).a;}
void main(){float c=h(vec2(0.)),l=h(vec2(-1.,0.)),r=h(vec2(1.,0.)),d=h(vec2(0.,-1.)),u=h(vec2(0.,1.));
  vec2 g=vec2(l-r,d-u)*relief*.5;vec3 n=normalize(vec3(g,1.));
  float wide=0.;for(int i=0;i<8;i++){float a=float(i)*.785;wide+=h(vec2(cos(a),sin(a))*(i%2==0?3.:7.));}
  float hollow=clamp(1.-(wide/8.-c)*2.2,.25,1.15);
  gl_FragColor=vec4(n.xy*.5+.5,c,hollow/1.2);}`;

const VERT = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';

/** Soft repeating noise in four channels, for mist, damp and where the moss stops. */
function cloud() {
  const n = 128, d = new Uint8Array(n * n * 4), r = rng(77);
  for (let c = 0; c < 4; c++) {
    const f = new Float32Array(n * n);
    for (const [cells, amp] of [[4, 0.5], [8, 0.27], [16, 0.15], [32, 0.08]]) {
      const g = Float32Array.from({ length: cells * cells }, r), s = cells / n;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const u = x * s, v = y * s, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b), i1 = (i + 1) % cells, j1 = (j + 1) % cells;
        f[y * n + x] += amp * ((g[j * cells + i] * (1 - p) + g[j * cells + i1] * p) * (1 - q) + (g[j1 * cells + i] * (1 - p) + g[j1 * cells + i1] * p) * q);
      }
    }
    for (let i = 0; i < f.length; i++) d[i * 4 + c] = Math.max(0, Math.min(255, ((f[i] - 0.5) * 1.7 + 0.5) * 255));
  }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

const stack = (mag: THREE.MagnificationTextureFilter) => {
  const t = new THREE.WebGLArrayRenderTarget(SIZE, SIZE, ROAD, { depthBuffer: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: mag, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, anisotropy: 4 });
  return t;
};
const colour = stack(THREE.NearestFilter), slope = stack(THREE.NearestFilter);

/** Paint every surface. Called once at the start, and again if the phone takes the graphics memory back. */
const paint = new THREE.ShaderMaterial({ uniforms: { which: { value: 0 } }, vertexShader: VERT, fragmentShader: PAINT, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
const tilt = new THREE.ShaderMaterial({ uniforms: { which: { value: 0 }, relief: { value: 1 }, src: { value: colour.texture } }, vertexShader: VERT, fragmentShader: SLOPE, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
/** What it is done with, so that the chip can be asked for it ahead. */
export const BRUSHES = [paint, tilt];
export function paintSurfaces(gl: THREE.WebGLRenderer, city = false) {
  const some = city ? SKINS : SKINS.slice(0, ROAD); for (const t of [colour, slope]) t.setSize(SIZE, SIZE, some.length);
  const was = gl.getRenderTarget(), quad = new FullScreenQuad();
  for (const [mat, out] of [[paint, colour], [tilt, slope]] as const) some.forEach((_, i) => {
    out.texture.generateMipmaps = i === some.length - 1; // the small copies are made once, when the stack is full
    mat.uniforms.which.value = i; if (mat === tilt) tilt.uniforms.relief.value = RELIEF[i];
    quad.material = mat; gl.setRenderTarget(out, i); quad.render(gl);
  });
  gl.setRenderTarget(was); quad.dispose();
}

/* ---- Light from small things ---- */

/** The strip of world round the road that small lights fall on, wrapped so that it can be endless. */
export const STRIP = { len: 98, z0: -27, deep: 38, per: 4 };
const LW = STRIP.len * STRIP.per, LH = STRIP.deep * STRIP.per;
/** What a light burns: it decides the colour, and whether it goes out with the road's lamps. */
export type Burn = 'flame' | 'lamp' | 'spore';
export interface Glim { x: number; y: number; z: number; burn: Burn; r: number; k: number }
export interface Shade { x: number; z: number; r: number; k: number }

/** Candles, lamps and glowing things light the ground through a picture of the road seen from above: any number of them for
    the price of one lookup. Red flame, green lamp, blue spore; alpha is where something stands and keeps the light off. */
export class LightMap {
  private data = new Uint8Array(LW * LH * 4).fill(255);
  readonly texture = new THREE.DataTexture(this.data, LW, LH);
  constructor() {
    for (let i = 0; i < this.data.length; i++) if (i % 4 < 3) this.data[i] = 0;
    const t = this.texture; t.wrapS = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  }
  /** Lay the light again between two points of the road. */
  relay(from: number, to: number, glims: Glim[], shades: Shade[]) {
    const { per, z0 } = STRIP, a = Math.floor(from * per), b = Math.ceil(to * per), w = b - a, f = new Float32Array(w * LH * 3), o = new Float32Array(w * LH).fill(1);
    const stamp = (x: number, z: number, r: number, each: (i: number, d: number) => void) => {
      const cx = x * per - a, cz = (z - z0) * per, R = r * per;
      for (let j = Math.max(0, Math.floor(cz - R)); j <= Math.min(LH - 1, cz + R); j++) for (let i = Math.max(0, Math.floor(cx - R)); i <= Math.min(w - 1, cx + R); i++) { const d = Math.hypot(i + 0.5 - cx, j + 0.5 - cz) / R; if (d < 1) each(j * w + i, d); }
    };
    for (const g of glims) { const c = g.burn === 'flame' ? 0 : g.burn === 'lamp' ? 1 : 2; stamp(g.x, g.z, g.r, (i, d) => { const q = 1 - d * d; f[i * 3 + c] += g.k * q * q / (1 + 5 * d * d); }); }
    for (const s of shades) stamp(s.x, s.z, s.r, (i, d) => { const q = 1 - d; o[i] *= 1 - s.k * q * q * (3 - 2 * q); });
    for (let j = 0; j < LH; j++) for (let i = 0; i < w; i++) {
      const k = (j * LW + (((a + i) % LW) + LW) % LW) * 4, n = j * w + i;
      for (let c = 0; c < 3; c++) this.data[k + c] = Math.min(255, Math.sqrt(f[n * 3 + c]) * 180);
      this.data[k + 3] = o[n] * 255;
    }
    this.texture.needsUpdate = true;
  }
}
export const lightMap = new LightMap();

/** Shared by everything the world is made of. */
export const env = {
  uSkin: { value: colour.texture }, uSlope: { value: slope.texture }, uCloud: { value: cloud() }, uLight: { value: lightMap.texture },
  uT: { value: 0 }, uFlame: { value: new THREE.Color() }, uLamp: { value: new THREE.Color() }, uSpore: { value: new THREE.Color() },
  uMist: { value: new THREE.Color() }, uHaze: { value: 0.5 }, uWet: { value: 0 }, uGloss: { value: GLOSS }, uRing: { value: new THREE.Vector3() },
  /** 1: the clear look. Haze keeps to the far distance, and each paving stone is one flat shape that keeps its colour as he walks by. */
  uClear: { value: 0 },
  /** Where the two who are fighting stand (x, z) and how wide a circle of stones goes dark round them. */
  uStandA: { value: new THREE.Vector3() }, uStandB: { value: new THREE.Vector3() },
  ...shadeEnv,
};

const LIGHT = /* glsl */ `
uniform sampler2D uLight,uCloud;uniform vec3 uFlame,uLamp,uSpore;
vec4 lightAt(vec2 p){vec4 c=texture2D(uLight,vec2(p.x/${STRIP.len}.,(p.y-(${STRIP.z0}.))/${STRIP.deep}.));return vec4(c.rgb*c.rgb*1.3,c.a);}
vec3 burn(vec3 l){return uFlame*l.r+uLamp*l.g+uSpore*l.b;}
`;
const MIST = /* glsl */ `
uniform vec3 uMist;uniform float uHaze,uT,uClear;
// low mist, drawn into the surfaces themselves so that it costs no extra layers
vec3 misty(vec3 c,vec3 w,vec3 glow){float a=texture2D(uCloud,w.xz*.045+vec2(uT*.006,uT*.002)).r,b=texture2D(uCloud,w.xz*.10-vec2(uT*.011,-uT*.003)).g;
  float back=smoothstep(-2.-6.*uClear,-10.-8.*uClear,w.z)*.85+smoothstep(4.5,9.,w.z)*.3*(1.-uClear),m=clamp(a*.9+b*.7-.42,0.,1.)*exp(-max(0.,w.y+.3)*.62)*back*uHaze;
  return mix(c,uMist+glow*.16,clamp(m,0.,.85));}
`;
export { LIGHT, MIST };

const HEAD = /* glsl */ `#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uSkin,uSlope;uniform float uWet;varying vec3 vW;${LIGHT}${MIST}${SHADE}${SHADE_FEET}
`;
/** After three's own lights: the small ones, the wet, the mist. Needs alb, wn (world normal), slope and shine. */
const TAIL = /* glsl */ `
#ifndef AT
#define AT vW
#define gN normalize(vWN)
#endif
  vec4 lm=lightAt(vW.xz);vec3 V=normalize(cameraPosition-vW);
  vec2 lg=vec2(dot(lightAt(vW.xz+vec2(.45,0.)).rgb,vec3(1.)),dot(lightAt(vW.xz+vec2(0.,.45)).rgb,vec3(1.)))-dot(lm.rgb,vec3(1.));
  vec3 ld=normalize(vec3(lg.x,.10+.25*dot(lm.rgb,vec3(1.)),lg.y)+1e-4);
  float reach=1.-smoothstep(1.2,6.5,vW.y)*.9;vec3 small=burn(lm.rgb)*reach;small/=1.+.45*max(small.r,max(small.g,small.b));
  float occ=mix(1.,lm.a,exp(-max(0.,vW.y)*1.6))*slope.a*1.2;
  vec3 lit=outgoingLight*occ+alb*small*(.35+.75*max(0.,dot(wn,ld)))*min(1.,occ);
  // what is wet shows the lamps again, upside down
  vec3 rf=reflect(-V,wn);float up=max(.12,rf.y);vec3 seen=burn(pow(lightAt(vW.xz+rf.xz/up*.9).rgb,vec3(1.6)));
  float fres=.08+.92*pow(1.-clamp(dot(V,wn),0.,1.),4.);lit+=seen*shine*fres*reach*.9*step(.0,rf.y);
  outgoingLight=misty(lit*shaded(AT,gN)+totalEmissiveRadiance*0.,vW,small);
`;

/** Quiets the pattern of a surface, so that shape and light do the work, and lays what is left in a few flat tones. Joints, boards and books keep more of theirs. */
const CALM = (kind: string, at: string, c: string, slope: string) => `{float kd=${kind},calm=kd<.5||kd>3.5&&kd<5.5||kd>12.5&&kd<13.5||kd>14.5?.6:.84;
          ${c}=mix(${c},textureLod(uSkin,${at},5.),calm);${slope}=mix(${slope},vec4(.5,.5,${slope}.z,.83),calm*.75);float m0=max(${c}.r,max(${c}.g,${c}.b));${c}.rgb*=mix(1.,(floor(m0*9.)+.5)/9./max(m0,.02),.8);}`;
/** For scenery built by scenery.ts: each corner says which surface it wears, what it burns with and how it hangs. */
export function sceneryMaterial(o: { local?: boolean } = {}) {
  const m = new THREE.MeshLambertMaterial({ side: THREE.FrontSide, fog: true });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, env);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 skin;attribute vec4 tint;varying vec3 vW,vTint,vWN;varying vec2 vT;flat varying vec2 vSkin;uniform float uT;`)
      .replace('#include <begin_vertex>', `vec3 transformed=position;vT=uv/${TILE}.;vSkin=skin.xy;vTint=tint.rgb*tint.rgb*4.;
        float hang=skin.z/255.;transformed.x+=sin(uT*1.1+position.z*2.+position.x*.7)*hang*.16;transformed.z+=sin(uT*.8+position.x*1.7)*hang*.10;
        if(skin.w>1.5)vT.y+=uT*.16;
        vW=(modelMatrix*vec4(transformed,1.)).xyz;vWN=normalize(mat3(modelMatrix)*normal);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `${HEAD}varying vec3 vTint,vWN;varying vec2 vT;flat varying vec2 vSkin;uniform float uGloss[${SKINS.length}];`)
      .replace('#include <color_fragment>', `vec4 skinC=texture(uSkin,vec3(vT,vSkin.x)),slope=texture(uSlope,vec3(vT,vSkin.x));
        // moss and dust settle on whatever lies flat
        ${o.local ? '' : CALM('vSkin.x', 'vec3(vT,vSkin.x)', 'skinC', 'slope')}
        vec3 alb=skinC.rgb*skinC.rgb*2.6*vTint;diffuseColor.rgb=alb;`)
      .replace('#include <normal_fragment_maps>', `vec2 bump=slope.xy*2.-1.;
        {vec3 q0=dFdx(vW),q1=dFdy(vW);vec2 s0=dFdx(vT),s1=dFdy(vT);vec3 N=normalize(vWN)*faceDirection,a=cross(q1,N),b=cross(N,q0),T=a*s0.x+b*s1.x,B=a*s0.y+b*s1.y;float d=max(dot(T,T),dot(B,B));
         vec3 wv=normalize(N+(d==0.?vec3(0.):(T*bump.x+B*bump.y)*inversesqrt(d)));normal=normalize((viewMatrix*vec4(wv,0.)).xyz);}
        vec3 wn=normalize((vec4(normal,0.)*viewMatrix).xyz);`)
      .replace('#include <opaque_fragment>', `float shine=uGloss[int(vSkin.x+.5)]*(.25+uWet)*skinC.g;${o.local ? '' : TAIL}
        ${o.local ? 'outgoingLight*=slope.a*1.2*shaded(vW,normalize(vWN));' : ''}
        if(vSkin.y>.5){vec3 g=vSkin.y<1.5?uFlame:vSkin.y<2.5?uLamp:vSkin.y<3.5?uSpore:vec3(1.);float f=vSkin.x<9.5?skinC.g*skinC.g*2.6:vSkin.y>2.5?skinC.g*1.1:.75+.35*skinC.g;outgoingLight=mix(outgoingLight,vSkin.x>19.5?g*vTint*skinC.rgb*skinC.rgb*1.35:g*vTint*f,.92);}
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `scenery${o.local ? 1 : 0}`;
  return m;
}
/** The one the whole world wears. */
export const scenery = sceneryMaterial();
export { CALM, HEAD, TAIL };
