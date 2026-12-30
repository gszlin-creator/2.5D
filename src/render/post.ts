import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

const VERT = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';

/** Scene -> depth-of-field -> bloom -> grade. The shallow focus is what makes the land read as a miniature. */
export class Post {
  private scene: THREE.WebGLRenderTarget;
  private soft: THREE.WebGLRenderTarget;
  private bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.2, 0.45, 1.05);
  private dof: THREE.ShaderMaterial;
  private grade: THREE.ShaderMaterial;
  private quad = new FullScreenQuad();

  constructor(private gl: THREE.WebGLRenderer) {
    const half = { type: THREE.HalfFloatType };
    this.scene = new THREE.WebGLRenderTarget(4, 4, { ...half, depthTexture: new THREE.DepthTexture(4, 4) });
    this.soft = new THREE.WebGLRenderTarget(4, 4, { ...half, depthBuffer: false });
    this.dof = new THREE.ShaderMaterial({
      uniforms: { tC: { value: null }, tD: { value: null }, px: { value: new THREE.Vector2() }, near: { value: 1 }, far: { value: 1 }, focus: { value: 14 }, maxR: { value: 6 } },
      vertexShader: VERT, depthTest: false, depthWrite: false,
      fragmentShader: /* glsl */ `
        varying vec2 v;uniform sampler2D tC,tD;uniform vec2 px;uniform float near,far,focus,maxR;
        float dist(vec2 u){float z=texture2D(tD,u).x*2.-1.;return 2.*near*far/(far+near-z*(far-near));}
        float coc(float d){float k=d-focus;return clamp((abs(k)-(k<0.?1.6:2.4))/(k<0.?4.5:13.),0.,1.)*maxR;}
        void main(){
          float d0=dist(v),c0=coc(d0);
          vec3 sum=texture2D(tC,v).rgb;float w=1.;
          for(int i=1;i<22;i++){
            float r=sqrt(float(i)/22.)*maxR,a=float(i)*2.39996;
            vec2 u=v+vec2(cos(a),sin(a))*r*px;
            float d=dist(u),c=coc(d);
            // a sharp thing in front never smears over the blur behind it
            if(d>d0) c=min(c,c0*1.6);
            float k=smoothstep(r-1.,r+1.,c);
            sum+=min(texture2D(tC,u).rgb,vec3(6.))*k;w+=k;
          }
          gl_FragColor=vec4(sum/w,1.);
        }`,
    });
    this.grade = new THREE.ShaderMaterial({
      uniforms: { tC: { value: null }, night: { value: 0 }, hurt: { value: 0 }, exposure: { value: 1 }, zoom: { value: 0 }, dim: { value: 0 }, ink: { value: 0 }, dye: { value: new THREE.Color() }, eye: { value: new THREE.Vector2(0.5, 0.5) } },
      vertexShader: VERT, depthTest: false, depthWrite: false,
      fragmentShader: /* glsl */ `
        varying vec2 v;uniform sampler2D tC;uniform float night,hurt,exposure,zoom,dim,ink;uniform vec2 eye;uniform vec3 dye;
        void main(){
          vec3 c=texture2D(tC,v).rgb;
          // rush lines: smear outwards from the blow, sharp at its centre
          if(zoom>.01){vec2 d=v-eye;float m=zoom*smoothstep(.06,.5,length(d));vec3 z=c;for(int i=1;i<9;i++)z+=texture2D(tC,eye+d*(1.-m*float(i)*.024)).rgb;c=z/9.;}
          // the world steps back while a big skill plays, and only light survives
          float lum=max(c.r,max(c.g,c.b));c*=mix(1.,.34+.66*smoothstep(.55,1.3,lum),dim);
          c*=exposure;
          c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);
          float l=dot(c,vec3(.2,.7,.1));
          c=mix(vec3(l),c,1.12);
          c=mix(c,c*vec3(1.05,1.,.92)+vec3(.0,.004,.02)*(1.-l),1.-night);
          float r=length((v-.5)*vec2(.9,1.05));
          c*=1.-smoothstep(.42,.86,r)*.5;
          c=mix(c,vec3(.6,.05,.05),hurt*smoothstep(.25,.75,r)*.6);
          c=clamp(c,0.,1.);
          // for a beat at the height of a blow the picture becomes a woodcut in three inks
          if(ink>.01){float q=dot(c,vec3(.3,.6,.1))+(fract((gl_FragCoord.x+gl_FragCoord.y)/7.)-.5)*.02;
            vec3 w=q<.045?vec3(.006,.003,.006):q<.27?dye:vec3(.82,.68,.44);c=mix(c,w,ink);}
          gl_FragColor=vec4(mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)),1.);
        }`,
    });
  }

  resize(w: number, h: number) {
    this.scene.setSize(w, h); this.soft.setSize(w, h);
    this.bloom.setSize(w, h);
    this.dof.uniforms.px.value.set(1 / w, 1 / h);
    this.dof.uniforms.maxR.value = Math.max(3.5, h / 105);
  }

  render(scene: THREE.Scene, cam: THREE.PerspectiveCamera, focus: number, night: number, hurt: number, zoom = 0, dim = 0, eye?: THREE.Vector3, ink = 0, dye?: THREE.Color) {
    const { gl } = this;
    gl.setRenderTarget(this.scene); gl.clear(); gl.render(scene, cam);
    const u = this.dof.uniforms;
    u.tC.value = this.scene.texture; u.tD.value = this.scene.depthTexture; u.near.value = cam.near; u.far.value = cam.far; u.focus.value = focus;
    this.quad.material = this.dof; gl.setRenderTarget(this.soft); this.quad.render(gl);
    this.bloom.strength = 0.2 + night * 0.2;
    this.bloom.render(gl, this.scene, this.soft, 0, false);
    const g = this.grade.uniforms;
    g.tC.value = this.soft.texture; g.night.value = night; g.hurt.value = hurt; g.zoom.value = zoom; g.dim.value = dim; g.ink.value = ink; if (dye) g.dye.value.copy(dye); if (eye) g.eye.value.set(eye.x * 0.5 + 0.5, eye.y * 0.5 + 0.5); g.exposure.value = 1.0 + night * 0.25;
    this.quad.material = this.grade; gl.setRenderTarget(null); this.quad.render(gl);
  }
}
