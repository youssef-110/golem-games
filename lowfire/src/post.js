import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
export class Post{
  constructor(renderer,scene,camera){const s=renderer.getDrawingBufferSize(new THREE.Vector2());
    this.rt=new THREE.WebGLRenderTarget(s.x,s.y,{type:THREE.HalfFloatType,samples:4});this.c=new EffectComposer(renderer,this.rt);this.c.renderTarget1.samples=0;this.c.setPixelRatio(1);this.c.setSize(s.x,s.y);
    this.c.addPass(new RenderPass(scene,camera));this.bloom=new UnrealBloomPass(new THREE.Vector2(s.x/2,s.y/2),.5,.65,.95);this.c.addPass(this.bloom);
    this.g=new ShaderPass({uniforms:{tDiffuse:{value:null},uT:{value:0},uExp:{value:1.15},uSh:{value:new THREE.Color(.9,1,1.15)},uHi:{value:new THREE.Color(1.05,1,.94)},uSat:{value:1.08},uHurt:{value:0},uLow:{value:0},uFade:{value:0},uFadeC:{value:new THREE.Color(0,0,0)},uAsp:{value:s.x/s.y},uVig:{value:1}},
      vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader:`varying vec2 v;uniform sampler2D tDiffuse;uniform float uT,uExp,uSat,uHurt,uLow,uFade,uAsp,uVig;uniform vec3 uSh,uHi,uFadeC;
      vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23))+uT)*43758.5);}
      void main(){vec2 d=v-.5;float r=dot(d*vec2(uAsp*.62,1.),d*vec2(uAsp*.62,1.));
        float ca=(.0012+.010*uHurt)*r*4.;vec3 c=vec3(texture2D(tDiffuse,v-d*ca).r,texture2D(tDiffuse,v).g,texture2D(tDiffuse,v+d*ca).b);
        c*=uExp;c=aces(c);float l=dot(c,vec3(.25,.65,.1));
        c*=mix(uSh,uHi,smoothstep(.0,.65,l));c=mix(vec3(l),c,uSat*(1.-.55*uLow));
        c*=mix(1.,smoothstep(1.02,.12,r*1.35),.72*uVig);
        c=mix(c,c*vec3(1.2,.35,.25)+vec3(.25,.02,.0)*smoothstep(.05,.5,r),clamp(uHurt+uLow*.45*(.7+.3*sin(uT*5.)),0.,1.)*smoothstep(.03,.5,r+.1*uHurt));
        c=pow(max(c,0.),vec3(1./2.2));c+=(h(v*917.)-.5)*.022;c=mix(c,uFadeC,uFade);
        gl_FragColor=vec4(c,1.);}`});this.c.addPass(this.g);this.u=this.g.uniforms}
  size(w,h){this.c.setSize(w,h);this.u.uAsp.value=w/h}
  render(){this.c.render()}
}
