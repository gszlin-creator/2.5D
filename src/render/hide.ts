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

const REACH = [2, 3.4, 5.2];
/** Such shade as it was worked out before, by what it belongs to: he is drawn up once for the road and again for his pictures, and creeps come back. */
const NOOKS = new Map<string, Uint8Array>();
/** Tells one heap of shapes from another. */
const print = (pts: ArrayLike<number>[], cell: number) => { let n = 0, a = 0, b = 0; pts.forEach((p, k) => { n += p.length / 3; for (let i = 0; i < p.length; i++) { a += p[i] * ((i % 3) + 1); b += p[i] * ((i + k) % 7); } }); return [cell, pts.length, n, a, b].join(' '); };
/** Shade in the places light does not get to, worked out once from how the shapes crowd each other at rest. */
export const crevices = (parts: Parameters<typeof creasing>[0], cell: number) => { for (const _ of creasing(parts, cell)); };
/** The same a little at a time. */
export function* creasing(parts: { g: THREE.BufferGeometry; at: THREE.Matrix4 }[], cell: number): Generator<void> {
  const pts = parts.map(({ g, at }) => { const p = g.attributes.position.clone() as THREE.BufferAttribute; p.applyMatrix4(at); return p.array; }); if (!pts.length) return;
  const name = print(pts, cell), had = NOOKS.get(name), dark = had ?? new Uint8Array(pts.reduce((s, p) => s + p.length / 3, 0)); if (!had) { yield* crowd(parts, pts, cell, dark); NOOKS.set(name, dark); if (NOOKS.size > 80) NOOKS.delete(NOOKS.keys().next().value!); }
  let at = 0; for (const { g } of parts) { const col = g.attributes.color; for (let i = 0; i < col.count; i++) { const s = dark[at++] / 255; if (s) col.setXYZ(i, col.getX(i) * (1 - s * 0.74), col.getY(i) * (1 - s * 0.78), col.getZ(i) * (1 - s * 0.64)); } }
}
/** How dark each corner is, from 0 to 255. */
function* crowd(parts: { g: THREE.BufferGeometry; at: THREE.Matrix4 }[], pts: ArrayLike<number>[], cell: number, dark: Uint8Array): Generator<void> {
  const box = new THREE.Box3(), a = new THREE.Vector3(), n = new THREE.Vector3(), { floor, sqrt } = Math; let to = 0;
  for (const p of pts) for (let i = 0; i < p.length; i += 3) box.expandByPoint(a.set(p[i], p[i + 1], p[i + 2]));
  // which cells have something in them. This runs for every creep as it turns up, so it is plain numbers in one flat list
  const X = floor(box.min.x / cell) - 1, Y = floor(box.min.y / cell) - 1, Z = floor(box.min.z / cell) - 1, W = floor(box.max.x / cell) - X + 2, H = floor(box.max.y / cell) - Y + 2, D = floor(box.max.z / cell) - Z + 2, full = new Uint8Array(W * H * D);
  for (const p of pts) for (let i = 0; i + 8 < p.length; i += 9) {
    if (i % 2304 === 0) yield;
    const ax = p[i], ay = p[i + 1], az = p[i + 2], bx = p[i + 3] - ax, by = p[i + 4] - ay, bz = p[i + 5] - az, cx = p[i + 6] - ax, cy = p[i + 7] - ay, cz = p[i + 8] - az, ex = cx - bx, ey = cy - by, ez = cz - bz;
    const s = Math.min(14, Math.ceil(sqrt(Math.max(bx * bx + by * by + bz * bz, cx * cx + cy * cy + cz * cz, ex * ex + ey * ey + ez * ez)) / cell)), f = s ? 1 / s : 0;
    for (let u = 0; u <= s; u++) for (let v = 0; v <= s - u; v++) full[floor((ax + (bx * u + cx * v) * f) / cell) - X + W * (floor((ay + (by * u + cy * v) * f) / cell) - Y + H * (floor((az + (bz * u + cz * v) * f) / cell) - Z))] = 1;
  }
  const dirs: THREE.Vector3[] = []; for (let i = 0; i < 14; i++) { const y = 1 - (i + 0.5) / 7, r = Math.sqrt(1 - y * y), q = i * 2.39996; dirs.push(new THREE.Vector3(Math.cos(q) * r, y, Math.sin(q) * r)); }
  for (const [k, { g, at }] of parts.entries()) {
    const p = pts[k], N = g.attributes.normal, kind = g.attributes.kind, turn = new THREE.Matrix3().setFromMatrix4(at);
    for (let i = 0; i < N.count; i++, to++) {
      if (i % 256 === 0) yield;
      if (kind.getX(i) === 5) continue;
      n.fromBufferAttribute(N, i).applyMatrix3(turn).normalize(); const ax = p[i * 3] + n.x * cell * 0.7, ay = p[i * 3 + 1] + n.y * cell * 0.7, az = p[i * 3 + 2] + n.z * cell * 0.7; let hit = 0, all = 0;
      for (const d of dirs) {
        const f = d.dot(n); if (f < 0.12) continue; all += f * 3;
        for (let q = 0; q < 3; q++) { const s = REACH[q] * cell, x = floor((ax + d.x * s) / cell) - X, y = floor((ay + d.y * s) / cell) - Y, z = floor((az + d.z * s) / cell) - Z; if (x >= 0 && y >= 0 && z >= 0 && x < W && y < H && z < D && full[x + W * (y + H * z)]) hit += f * (q ? 0.8 : 1); }
      }
      dark[to] = Math.round(Math.min(1, (hit / all) * 1.35) * 255);
    }
  }
}
