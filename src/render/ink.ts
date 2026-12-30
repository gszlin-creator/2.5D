import * as THREE from 'three';

/* A black line round every part of a figure, so that an arm still reads in front of a chest at sixty pixels tall. A second,
   slightly larger skin, seen only from behind, shows wherever one part stands clear of the next. */

/** How wide the line is, and how far one part must stand in front of another before there is one. World units. */
const WIDE = 0.026, CLEAR = 0.035;
const black = new THREE.ShaderMaterial({
  side: THREE.BackSide, blending: THREE.NoBlending,
  vertexShader: /* glsl */ `
    #include <common>
    #include <skinning_pars_vertex>
    void main(){
      #include <skinbase_vertex>
      #include <beginnormal_vertex>
      #include <skinnormal_vertex>
      #include <begin_vertex>
      #include <skinning_vertex>
      vec4 e=modelViewMatrix*vec4(transformed,1.);vec2 n=(normalMatrix*objectNormal).xy;
      e.xy+=n/max(length(n),.0001)*${WIDE};e.z-=${CLEAR};gl_Position=projectionMatrix*e;}`,
  // the alpha is a mark: neither the sprite's own edge nor the lens paints over it
  fragmentShader: 'void main(){gl_FragColor=vec4(.004,.003,.008,.7);}',
});
/** Lines round everything on a model that has been baked, but for the joints in `not`. */
export function ink(root: THREE.Object3D, not: Set<THREE.Object3D>) {
  const all: THREE.Mesh[] = []; root.traverse((o) => { if (o instanceof THREE.Mesh && !not.has(o.parent!)) all.push(o); });
  for (const m of all) {
    const line = m instanceof THREE.SkinnedMesh ? new THREE.SkinnedMesh(m.geometry, black) : new THREE.Mesh(m.geometry, black);
    if (line instanceof THREE.SkinnedMesh) line.bind((m as THREE.SkinnedMesh).skeleton, (m as THREE.SkinnedMesh).bindMatrix);
    line.frustumCulled = false; line.userData.ink = true; m.parent!.add(line);
  }
}
