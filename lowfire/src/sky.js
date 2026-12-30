// Night sky: gradient, glazed clouds, stars, a cratered moon. Also feeds the reflections on the glaze.
import * as THREE from 'three';
import {U} from './clay.js';
export class Sky{
  constructor(){this.u={uTime:U.uTime,uNoise:U.uNoise,uMoonDir:U.uMoonDir,uTop:{value:new THREE.Color()},uMid:{value:new THREE.Color()},uLow:{value:new THREE.Color()},uMoonC:{value:new THREE.Color('#e8f0ff')},uMoonS:{value:.09},uCloud:{value:.6},uCloudC:{value:new THREE.Color()},uStars:{value:1},uEnv:{value:0},uWarmE:{value:new THREE.Color('#ff9a50')}};
    const m=new THREE.ShaderMaterial({uniforms:this.u,side:THREE.BackSide,depthWrite:false,vertexShader:`varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
      fragmentShader:`varying vec3 vD;uniform float uTime,uMoonS,uCloud,uStars,uEnv;uniform vec3 uMoonDir,uTop,uMid,uLow,uMoonC,uCloudC,uWarmE;uniform mediump sampler3D uNoise;
      float h3(vec3 p){return fract(sin(dot(p,vec3(17.1,113.5,71.7)))*43758.5453);}
      void main(){vec3 d=normalize(vD);float y=d.y;vec3 c=mix(uLow,uMid,smoothstep(-.02,.22,y));c=mix(c,uTop,smoothstep(.15,.75,y));
        float md=dot(d,uMoonDir);c+=uMoonC*(pow(max(md,0.),220.)*.35+pow(max(md,0.),18.)*.16);
        vec3 g=d*150.;vec3 id=floor(g);float s=h3(id);vec3 f=fract(g)-.5;float st=step(.9925,s)*smoothstep(.34,.0,length(f))*(.5+.5*sin(uTime*(1.+s*3.)+s*900.));c+=st*uStars*smoothstep(.05,.4,y)*vec3(.8,.9,1.)*1.6;
        float ang=acos(clamp(md,-1.,1.));float disc=smoothstep(uMoonS,uMoonS*.965,ang);
        if(disc>0.){vec3 r=normalize(cross(vec3(0,1,0),uMoonDir)),up=cross(uMoonDir,r);vec2 q=vec2(dot(d,r),dot(d,up))/uMoonS;float z=sqrt(max(0.,1.-dot(q,q)));vec3 sp=vec3(q,z);
          float n=texture(uNoise,sp*.22).a,n2=texture(uNoise,sp*.7+.3).a;float cr=smoothstep(.35,.6,n);float ringl=smoothstep(.02,.0,abs(texture(uNoise,sp*.12+.7).a-.55));
          vec3 mc=uMoonC*(.62+.5*cr+.25*(n2-.5)-.12*ringl)*(.55+.45*z);c=mix(c,mc*1.25,disc);}
        vec2 cp=d.xz/(abs(y)+.16);float cl=texture(uNoise,vec3(cp*.10+uTime*.0012,.2)).a*.65+texture(uNoise,vec3(cp*.33-uTime*.002,.6)).a*.35;
        float cm=smoothstep(.62-uCloud*.25,.86-uCloud*.18,cl)*smoothstep(.0,.18,y);float edge=smoothstep(.0,.5,cm)*(1.-smoothstep(.4,1.,cm));
        c=mix(c,uCloudC*(1.+3.*pow(max(md,0.),6.)),cm*.8);c+=uMoonC*edge*pow(max(md,0.),4.)*.35;
        if(uEnv>.5){c=mix(c,uLow*.35,smoothstep(.0,-.25,y));float a=atan(d.z,d.x);c+=uWarmE*1.6*smoothstep(.93,1.,sin(a*3.+.6))*smoothstep(.16,.0,abs(y-.06));c+=uMoonC*smoothstep(.97,.995,md)*5.;}
        gl_FragColor=vec4(c,1.);}`});
    this.mesh=new THREE.Mesh(new THREE.SphereGeometry(10,48,32),m);this.mesh.frustumCulled=false;this.mesh.renderOrder=-10}
  env(renderer){const s=new THREE.Scene();s.add(this.mesh.clone());this.u.uEnv.value=1;const p=new THREE.PMREMGenerator(renderer);const rt=p.fromScene(s,.02,.1,100);this.u.uEnv.value=0;p.dispose();this.rt?.dispose();this.rt=rt;return rt.texture}
}
