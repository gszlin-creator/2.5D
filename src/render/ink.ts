import * as THREE from 'three';

/* A black line round every part of a figure, so that an arm still reads in front of a chest at sixty pixels tall. A second,
   slightly larger skin, seen only from behind, shows wherever one part stands clear of the next. */

/** wide: the width of the line. clear: how far one part must stand in front of another before there is one. Both in world units.
    colour: near black unless told otherwise. not: joints that get none, such as the pieces of a face. gone: while this is above nothing, the figure is coming apart and the line has already left. */
export interface Ink { wide?: number; clear?: number; colour?: string; not?: Set<THREE.Object3D>; gone?: { value: number };
  /** inner: only where one part of the figure crosses another, as a dark shade of what is there. Its outline against the world is left to the lens, which draws one pixel. Needs a figure that marks itself in the alpha channel. */ inner?: boolean }
const line = ({ wide = 0.036, clear = 0.01, colour = '#0c0a14', gone = { value: 0 }, inner = false }: Ink) => new THREE.ShaderMaterial({
  side: THREE.BackSide, ...(inner ? { blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.DstAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, depthWrite: false } : { blending: THREE.NoBlending }), uniforms: { wide: { value: wide }, clear: { value: clear }, c: { value: new THREE.Color(colour) }, gone },
  vertexShader: /* glsl */ `
    uniform float wide,clear;
    #include <common>
    #include <skinning_pars_vertex>
    void main(){
      #include <skinbase_vertex>
      #include <beginnormal_vertex>
      #include <skinnormal_vertex>
      #include <begin_vertex>
      #include <skinning_vertex>
      vec4 e=modelViewMatrix*vec4(transformed,1.);vec2 n=(normalMatrix*objectNormal).xy;
      e.xy+=n/max(length(n),.0001)*wide;e.z-=clear;gl_Position=projectionMatrix*e;}`,
  // the alpha is a mark: neither the sprite's own edge nor the lens paints over it
  fragmentShader: 'uniform vec3 c;uniform float gone;void main(){if(gone>.01)discard;gl_FragColor=vec4(c,.7);}',
});
/** Lines round everything on a model that has been baked. Set root.userData.ink and `bake` does it. */
export function ink(root: THREE.Object3D, how: Ink) {
  const all: THREE.Mesh[] = [], black = line(how); root.traverse((o) => { if (o instanceof THREE.Mesh && !how.not?.has(o.parent!)) all.push(o); });
  for (const m of all) {
    const twin = m instanceof THREE.SkinnedMesh ? new THREE.SkinnedMesh(m.geometry, black) : new THREE.Mesh(m.geometry, black);
    if (twin instanceof THREE.SkinnedMesh) twin.bind((m as THREE.SkinnedMesh).skeleton, (m as THREE.SkinnedMesh).bindMatrix);
    twin.frustumCulled = false; twin.userData.ink = true; if (how.inner) twin.renderOrder = 1; m.parent!.add(twin);
  }
}
