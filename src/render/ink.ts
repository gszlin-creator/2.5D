import * as THREE from 'three';

/* A black line round every part of a figure, so that an arm still reads in front of a chest at sixty pixels tall. A second,
   slightly larger skin, seen only from behind, shows wherever one part stands clear of the next. */

/** wide: the width of the line. clear: how far one part must stand in front of another before there is one. Both in world units.
    colour: near black unless told otherwise. not: joints that get none, such as the pieces of a face. gone: while this is above nothing, the figure is coming apart and the line has already left. */
export interface Ink { wide?: number; clear?: number; colour?: string; not?: Set<THREE.Object3D>; gone?: { value: number };
  /** hair: exactly one pixel of the picture wide at any distance, in place of `wide`. It leaves no depth behind, so the lens adds no line of its own beside it. */ hair?: boolean }
const line = ({ wide = 0.036, clear = 0.01, colour = '#0c0a14', gone = { value: 0 }, hair = false }: Ink) => new THREE.ShaderMaterial({
  side: THREE.BackSide, blending: THREE.NoBlending, depthWrite: !hair, uniforms: { wide: { value: wide }, clear: { value: clear }, c: { value: new THREE.Color(colour) }, dot2: { value: new THREE.Vector2() }, gone },
  vertexShader: /* glsl */ `
    uniform float wide,clear;uniform vec2 dot2;
    #include <common>
    #include <skinning_pars_vertex>
    void main(){
      #include <skinbase_vertex>
      #include <beginnormal_vertex>
      #include <skinnormal_vertex>
      #include <begin_vertex>
      #include <skinning_vertex>
      vec4 e=modelViewMatrix*vec4(transformed,1.);vec2 n=(normalMatrix*objectNormal).xy;
      n/=max(length(n),.0001);if(dot2.x<=0.)e.xy+=n*wide;e.z-=clear;gl_Position=projectionMatrix*e;gl_Position.xy+=n*dot2*gl_Position.w;}`,
  // the alpha is a mark: neither the sprite's own edge nor the lens paints over it
  fragmentShader: 'uniform vec3 c;uniform float gone;void main(){if(gone>.01)discard;gl_FragColor=vec4(c,.7);}',
});
/** Lines round everything on a model that has been baked. Set root.userData.ink and `bake` does it. */
export function ink(root: THREE.Object3D, how: Ink) {
  const all: THREE.Mesh[] = [], black = line(how); root.traverse((o) => { if (o instanceof THREE.Mesh && !how.not?.has(o.parent!)) all.push(o); });
  for (const m of all) {
    const twin = m instanceof THREE.SkinnedMesh ? new THREE.SkinnedMesh(m.geometry, black) : new THREE.Mesh(m.geometry, black);
    if (twin instanceof THREE.SkinnedMesh) twin.bind((m as THREE.SkinnedMesh).skeleton, (m as THREE.SkinnedMesh).bindMatrix);
    twin.frustumCulled = false; twin.userData.ink = true; 
    if (how.hair) {
      // drawn last, because it leaves no depth and the floor would cover it
      twin.renderOrder = 1; const dot = black.uniforms.dot2.value as THREE.Vector2;
      twin.onBeforeRender = (gl) => { const to = gl.getRenderTarget(); if (!to) return; const x = 2.2 / to.width, y = 2.2 / to.height; if (dot.x !== x || dot.y !== y) { dot.set(x, y); black.uniformsNeedUpdate = true; } };
    }
    m.parent!.add(twin);
  }
}
