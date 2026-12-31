import * as THREE from 'three';

/* What foes are made of. The big ones stand in the scene and are lit by it; the small ones are drawn as sprites.
   Both take their surface from here: broad flat patches of a few tones, cut square, and never per-pixel speckle. */

export const SURFACE = /* glsl */ `
  float h1(vec3 q){q=fract(q*.3183+vec3(.71,.113,.419));q*=17.;return fract(q.x*q.y*q.z*(q.x+q.y+q.z));}
  // distance to the nearest seam between cells, and which cell
  vec2 cells(vec3 q){vec3 i=floor(q),f=fract(q);float a=9.,b=9.,id=0.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 g=vec3(x,y,z),o=vec3(h1(i+g),h1(i+g+7.3),h1(i+g+3.1))*.8+.1;vec3 e=g+o-f;float d=dot(e,e);if(d<a){b=a;a=d;id=h1(i+g+1.7);}else if(d<b)b=d;}return vec2(sqrt(b)-sqrt(a),id);}
  // The Merchant's own skin (18) and his sack (19), in shapes about two game pixels wide with hard edges, so that he is as clearly
  // made of pixels as the floor he stands on.
  // the way his surface faces, set by whoever calls: his panels are cut from it
  vec3 facing=vec3(0.,1.,0.);
  // how finely they are cut: a bigger body needs more of them, or each one shows as a smooth ball
  float panes=1.7;
  vec3 worn(vec3 p,float kind,vec3 b){
    // big flat panels with a pixel edge, like planes cut in wood: they follow brow, cheek and shoulder because they come
    // from the way the surface faces. No single-pixel grain: that read as mottled, and none at all read as smooth
    vec3 n=floor(normalize(facing)*panes+.5);float t=dot(n/max(length(n),.5),vec3(.2,.8,.56))+(h1(n+4.)-.5)*.7; // neighbours differ a little, so each panel shows
    if(kind<18.5)return b*(t>.72?vec3(1.42,1.34,1.04):t>.28?vec3(1.06):t>-.12?vec3(.72,.8,.8):vec3(.5,.62,.7));
    // sacking: the same panels, big folds hanging from the neck, a seam somebody else sewed, and a faint weave
    vec3 w=floor(p*22.),q=(w+.5)/22.;float a=atan(q.x-.02,-(q.z+.33)),y=q.y+.1,fold=abs(sin(a*3.+sin(y*5.)*.7+1.3)),seam=abs(a-.75-.12*sin(y*6.));vec2 c=cells(q*vec3(3.4,2.5,3.4)+7.);
    b*=t>.6?vec3(1.3,1.24,1.04):t>.05?vec3(1.):vec3(.7,.67,.74);
    b*=mod(w.x+w.y+w.z,2.)<.5?vec3(.94,.93,.95):vec3(1.03,1.03,1.);
    b*=fold<.16?vec3(.5,.45,.5):fold<.44?vec3(.8,.77,.8):vec3(1.04);
    // slack cloth: broad facets, each one flat tone, with a dark crease where two meet
    b*=c.y<.3?vec3(.5,.45,.52):c.y>.66?vec3(1.55,1.42,1.1):vec3(1.);if(c.x<.08)b*=vec3(.5,.45,.52);
    if(seam<.05)b*=.42;else if(seam<.17&&mod(w.y,3.)<.5)b=vec3(.42,.36,.24);
    return b;
  }
  void surface(vec3 p,float up,float kind,float moss,float fine,inout vec3 base,out vec3 bump,out float gloss){
    // Modelled in clay. moss says how hidden (0) or how worn (1) the place is. The paint is laid in whole flat shapes: creases,
    // the plain colour, and worn edges. Inside those lie
    // a few smaller shapes one step darker and cooler, or lighter and warmer. No hue is broken up and nothing is speckled, so the
    // light, the glow and the haze lead. Everything is cut to pixels. Skin (18) and sacking (19) are the Merchant's.
    if(kind>10.5){
      gloss=kind>14.5&&kind<16.5?.7:0.;float quiet=step(17.5,kind),cloth=step(16.5,kind)*(1.-quiet);
      vec3 q=(floor(p*34.*fine)+.5)/(34.*fine);vec2 a=cells(q*2.5*fine+3.),b=cells(q*vec3(12.,10.,12.)*fine);
      float v=moss+(a.y-.5)*.2*(1.-quiet)+(b.y-.5)*.06*(1.-quiet);
      {float m=max(max(base.r,max(base.g,base.b)),.004);base*=exp2(floor(log2(m)*1.6+.5)/1.6)/m;}
      vec3 rub=base*vec3(1.75,1.5,1.16)+vec3(.03,.022,.01);
      base*=mix(vec3(1.),b.y<.24?vec3(.7,.72,.84):b.y>.8?vec3(1.3,1.22,1.06):vec3(1.),1.-quiet);
      base=v<.33?base*vec3(.42,.36,.56):v>.7?rub:base;
      if(quiet>.5)base=worn(p,kind,base);
      bump=(vec3(a.y,fract(a.y*7.3),fract(a.y*13.7))-.5)*.5*(1.-quiet)*(1.-cloth*.7);return;}
    vec3 cut=vec3(7.,9.,7.);float facet=.34,deep=.2;gloss=0.;
    if(kind>.5&&kind<1.5){cut=vec3(12.,5.,8.);}
    if(kind>1.5&&kind<2.5){cut=vec3(6.,8.,6.);facet=.6;deep=.24;}
    if(kind>2.5&&kind<3.5){cut=vec3(11.,3.2,11.);facet=.2;deep=.16;}
    if(kind>3.5&&kind<4.5){cut=vec3(6.,6.,6.);facet=.2;deep=.2;gloss=.5;}
    if(kind>5.5&&kind<6.5){facet=.3;gloss=.35;}
    if(kind>6.5&&kind<7.5){facet=.22;gloss=.6;}
    if(kind>7.5&&kind<8.5){cut=vec3(9.,6.,9.);facet=.4;deep=.15;gloss=.1;}
    if(kind>8.5&&kind<9.5){cut=vec3(15.,2.6,15.);facet=.42;deep=.26;}
    if(kind>9.5){bump=vec3(0.);float t=floor(h1(floor(p*vec3(9.,6.,9.)*fine))*3.)/2.;base*=.88+.24*t;return;}
    vec3 q=p*cut*fine;q+=.3*sin(q.yzx*1.3+1.);
    float a=h1(floor(q)),b=h1(floor(q*vec3(2.1,1.7,2.1)+5.)),t=floor((a*.6+b*.4)*4.)/3.;
    bump=(vec3(h1(floor(q)+2.),h1(floor(q)+4.),h1(floor(q)+6.))-.5)*facet;
    vec3 lit=base*vec3(1.16,1.06,.9),shut=base*vec3(.8,.84,1.04);
    if(kind>5.5&&kind<7.5){vec2 c=cells(p*(kind<6.5?4.6:6.5)*fine);t=floor((c.y*.7+a*.3)*4.)/3.;float seam=step(c.x,kind<6.5?.1:.06);base=mix(shut*(1.-deep),lit*(1.+deep),t)*(1.-seam*.42);bump+=(vec3(c.y,fract(c.y*7.),fract(c.y*13.))-.5)*.25;}
    else base=mix(shut*(1.-deep),lit*(1.+deep),t);
    if(kind>7.5&&kind<8.5){vec2 c=cells(p*vec3(3.,4.4,3.)*fine+2.);base*=1.-.5*step(c.x,.035);if(c.y>.74)base*=vec3(.74,.62,.46);}
    if(kind>3.5&&kind<4.5&&b>.8)base=mix(base,vec3(.2,.075,.03),.55);
    if(moss>0.&&up+(a-.5)*.7+(b-.5)*.4>1.05-moss){base=mix(vec3(.055,.1,.02),vec3(.19,.27,.045),floor((a*.5+b*.5)*3.)/2.);bump*=.6;gloss=0.;}
  }`;

/** The small foes' sprite. Four tones to a colour, clean edges between them. */
export const hide = new THREE.ShaderMaterial({
  side: THREE.DoubleSide,
  vertexShader: /* glsl */ `
    attribute vec3 color;attribute vec2 kind;varying vec3 c,p,n,wn,on;varying vec2 k;
    #include <common>
    #include <skinning_pars_vertex>
    void main(){
      #include <skinbase_vertex>
      #include <beginnormal_vertex>
      #include <skinnormal_vertex>
      #include <begin_vertex>
      #include <skinning_vertex>
      c=color;k=kind;p=position;on=normal;n=normalMatrix*objectNormal;wn=mat3(modelMatrix)*objectNormal;gl_Position=projectionMatrix*modelViewMatrix*vec4(transformed,1.);}`,
  fragmentShader: `varying vec3 c,p,n,wn,on;varying vec2 k;${SURFACE}
    void main(){
      vec3 N=normalize(n);if(!gl_FrontFacing&&(k.x<9.5||k.x>10.5))N=-N;
      if(k.x>4.5&&k.x<5.5){gl_FragColor=vec4(c*(1.+.5*smoothstep(.4,1.,N.z)),.75);return;}
      facing=on;vec3 base=c,bump;float gloss,up=normalize(wn).y;surface(p,up,k.x,k.y,1.5,base,bump,gloss);if(k.x>16.5&&k.x<17.5&&!gl_FrontFacing)base*=.3;N=normalize(N+bump);
      float d=dot(N,normalize(vec3(-.5,.72,.52)))*.5+.5+up*.05;d+=gloss*.4*step(.9,dot(N,normalize(vec3(-.38,.62,.68))));
      float t=floor(clamp(d,0.,.999)*5.)/4.;
      vec3 dark=base*vec3(.2,.17,.34)+vec3(.003,.002,.01),mid=base*vec3(.72,.68,.8),hot=base*vec3(1.5,1.4,1.1)+vec3(.03,.026,.008);
      gl_FragColor=vec4(t<.5?mix(dark,mid,t*2.):mix(mid,hot,t*2.-1.),1.);
    }`,
});

export interface Tints { flash: { value: number }; tint: { value: THREE.Color }; gone: { value: number }; glow: { value: number } }
/** A big foe's surface: the scene's own lights and shadows fall on it. */
export function solidHide(u: Tints) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uFlash: u.flash, uTint: u.tint, uGone: u.gone, uGlow: u.glow });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 kind;varying vec2 vK;varying vec3 vP,vW,vU;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvK=kind;vP=position;vU=mat3(modelMatrix)*objectNormal;vW=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vK;varying vec3 vP,vW,vU;uniform float uFlash,uGone,uGlow;uniform vec3 uTint;vec3 hBump;float hGloss,hLit;${SURFACE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        // at the very edge of a shape the colour can run past the end of its scale and come back as a stray bright dot
        diffuseColor.rgb=max(diffuseColor.rgb,vec3(.003));hLit=step(4.5,vK.x)*step(vK.x,5.5);hBump=vec3(0.);hGloss=0.;
        if(uGone>0.&&h1(floor(vP*16.))*.7+.3*clamp(vW.y/5.,0.,1.)<uGone)discard;
        if(hLit<.5)surface(vP,normalize(vU).y,vK.x,vK.y,1.,diffuseColor.rgb,hBump,hGloss);if(vK.x>16.5&&vK.x<17.5&&!gl_FrontFacing)diffuseColor.rgb*=.3;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if(vK.x>9.5&&vK.x<10.5&&!gl_FrontFacing)normal=-normal;normal=normalize(normal+hBump);`)
      .replace('#include <opaque_fragment>', `
        // light falls in flat steps, cool where it is dark and warm where it is bright
        if(hLit<.5){vec3 li=(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)/max(diffuseColor.rgb,vec3(.002));float L=max(max(li.r,max(li.g,li.b)),.02),s=floor(log2(L)/.95+.5),Q=exp2(s*.95);
          outgoingLight=diffuseColor.rgb*li*(Q/L)*mix(vec3(.84,.92,1.26),vec3(1.1,1.,.86),clamp((s+2.)*.33,0.,1.))+totalEmissiveRadiance;}
        #include <opaque_fragment>`)
      .replace('#include <emissivemap_fragment>', `
        float rim=pow(max(0.,1.-abs(normal.z)),3.);
        totalEmissiveRadiance=mix(diffuseColor.rgb*(.12+uGlow*.06+hLit*(1.2+uGlow)+hGloss*step(.93,dot(normal,normalize(vec3(-.4,.6,.65))))*1.6+step(.42,rim)*.13*(1.-hLit)),uTint*(.3+1.1*max(diffuseColor.r,diffuseColor.g)),uFlash*mix(rim*2.2,.6+.4*rim,smoothstep(.12,.4,uFlash)));
        if(uGone>0.&&h1(floor(vP*16.))*.7+.3*clamp(vW.y/5.,0.,1.)<uGone+.06)totalEmissiveRadiance+=vec3(2.2,1.1,.3);`);
  };
  return m;
}

/** Shade in the places light does not get to, worked out once from how the shapes crowd each other at rest. */
export function crevices(parts: { g: THREE.BufferGeometry; at: THREE.Matrix4 }[], cell: number) {
  const full = new Set<number>(), key = (x: number, y: number, z: number) => (Math.floor(x / cell) + 512) * 1048576 + (Math.floor(y / cell) + 512) * 1024 + Math.floor(z / cell) + 512;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  const pts = parts.map(({ g, at }) => { const p = g.attributes.position.clone() as THREE.BufferAttribute; p.applyMatrix4(at); return p; });
  for (const p of pts) for (let i = 0; i + 2 < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    const s = Math.min(14, Math.ceil(Math.max(a.distanceTo(b), a.distanceTo(c), b.distanceTo(c)) / cell));
    for (let u = 0; u <= s; u++) for (let v = 0; v <= s - u; v++) { const k = s ? u / s : 0, l = s ? v / s : 0, m = 1 - k - l; full.add(key(a.x * m + b.x * k + c.x * l, a.y * m + b.y * k + c.y * l, a.z * m + b.z * k + c.z * l)); }
  }
  const dirs: THREE.Vector3[] = []; for (let i = 0; i < 14; i++) { const y = 1 - (i + 0.5) / 7, r = Math.sqrt(1 - y * y), q = i * 2.39996; dirs.push(new THREE.Vector3(Math.cos(q) * r, y, Math.sin(q) * r)); }
  parts.forEach(({ g, at }, k) => {
    const p = pts[k], N = g.attributes.normal, col = g.attributes.color, kind = g.attributes.kind, turn = new THREE.Matrix3().setFromMatrix4(at);
    for (let i = 0; i < p.count; i++) {
      if (kind.getX(i) === 5) continue;
      a.fromBufferAttribute(p, i); n.fromBufferAttribute(N, i).applyMatrix3(turn).normalize(); let hit = 0, all = 0;
      for (const d of dirs) { const f = d.dot(n); if (f < 0.12) continue; for (const s of [2, 3.4, 5.2]) { all += f; b.copy(a).addScaledVector(n, cell * 0.7).addScaledVector(d, s * cell); if (full.has(key(b.x, b.y, b.z))) { hit += f * (s < 3 ? 1 : 0.8); } } }
      const s = Math.min(1, (hit / all) * 1.35); col.setXYZ(i, col.getX(i) * (1 - s * 0.74), col.getY(i) * (1 - s * 0.78), col.getZ(i) * (1 - s * 0.64));
    }
  });
}
