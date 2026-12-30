// Still black water with a true mirror, shore foam, moon glitter and rings where something steps.
import * as THREE from 'three';
import {U,FOG} from './clay.js';
export class Water{
  constructor(){this.rt=new THREE.WebGLRenderTarget(640,360,{type:THREE.HalfFloatType,samples:0});this.cam=new THREE.PerspectiveCamera();this.tm=new THREE.Matrix4();
    this.rings=[...Array(14)].map(()=>new THREE.Vector4(0,0,-99,0));this.ri=0;
    this.u={...U,tR:{value:this.rt.texture},uTM:{value:this.tm},uDeep:{value:new THREE.Color('#03101c')},uShal:{value:new THREE.Color('#1d5a66')},uGlint:{value:new THREE.Color('#bcd4ff')},uRings:{value:this.rings},uFoam:{value:.6},uChop:{value:1},uSelf:{value:0}};
    const mat=this.mat=new THREE.ShaderMaterial({uniforms:this.u,transparent:true,vertexShader:`varying vec3 vW;varying vec4 vR;uniform mat4 uTM;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vR=uTM*w;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader:`varying vec3 vW;varying vec4 vR;uniform sampler2D tR,uHMap;uniform vec4 uHBox,uKiln,uRings[14];uniform vec3 uDeep,uShal,uGlint,uWarm;uniform float uFoam,uChop,uSelf;
      ${FOG}
      void main(){vec2 p=vW.xz;float t=uTime;vec3 V=cameraPosition-vW;float dist=length(V);V/=dist;
        vec3 a=texture(uNoise,vec3(p*.055+t*.010,t*.045)).rgb*2.-1.,b=texture(uNoise,vec3(p*.17-t*.018,t*.07+.3)).rgb*2.-1.,c=texture(uNoise,vec3(p.yx*.5,t*.11)).rgb*2.-1.;
        vec2 n=(a.xy*.8+b.xy*.7+c.xy*.5*clamp(1.-dist*.02,0.,1.))*.10*uChop;float rg=0.;
        for(int i=0;i<14;i++){vec4 r=uRings[i];float age=t-r.z;if(age<0.||age>2.2)continue;vec2 d=p-r.xy;float l=length(d),q=l-age*1.9;float k=exp(-q*q*9.)*(1.-age/2.2)*r.w;n+=d/max(l,.05)*sin(q*14.)*k*.45;rg+=k*smoothstep(.2,1.,cos(q*14.));}
        float h=texture2D(uHMap,(p-uHBox.xy)/uHBox.zw).r;vec2 o=abs((p-uHBox.xy)/uHBox.zw-.5);if(max(o.x,o.y)>.5)h=-5.;
        float dep=uWater-h;vec3 N=normalize(vec3(-n.x,1.,-n.y));
        vec4 q=vR;q.xy+=n*.9*q.w*clamp(.25+dist*.03,.25,.7);vec3 R=texture2DProj(tR,q).rgb;
        float f=.05+.95*pow(1.-max(dot(N,V),0.),4.2);
        float cl=1.-exp(-max(dep,0.)*1.5);
        vec3 body=mix(uShal,uDeep,smoothstep(.0,2.2,dep));body*=1.+uSelf*2.*texture(uNoise,vec3(p*.06,t*.03)).a;
        vec3 col=mix(body,R,clamp(f*1.15,0.,1.));
        vec3 H=normalize(V+uMoonDir);float sp=pow(max(dot(normalize(vec3(-n.x*2.6,1.,-n.y*2.6)),H),0.),420.);col+=uGlint*min(sp*2.2,1.3);
        float nf=texture(uNoise,vec3(p*.22,t*.05)).a,nf2=texture(uNoise,vec3(p*.6+3.,t*.09)).a;
        float band=smoothstep(.42,.0,abs(dep-.10-.10*sin(t*.7+nf*9.))-.02+nf*.35);
        float line=(1.-smoothstep(.02,.10+.05*nf2,abs(dep-.16-.12*nf-.05*sin(t*.8+nf*12.))));
        float foam=clamp(line*.8+band*.0+rg*.35,0.,1.)*uFoam*step(-.05,dep);
        col=mix(col,(uShal*1.2+uGlint*.22),foam);
        float al=clamp(mix(cl,1.,f*.8)+foam+uSelf*.6,0.,1.)*smoothstep(-.02,.05,dep);
        gl_FragColor=vec4(applyFog(col,vW),al);}`});
    this.mesh=new THREE.Mesh(new THREE.PlaneGeometry(900,900,1,1).rotateX(-Math.PI/2),mat);this.mesh.renderOrder=5;this.mesh.frustumCulled=false}
  ring(x,z,s=1){this.rings[this.ri++%14].set(x,z,U.uTime.value,s)}
  reflect(renderer,scene,camera){const y=this.mesh.position.y=U.uWater.value;const c=this.cam;if(camera.position.y<y+.05)return;
    const cw=new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld),rot=new THREE.Matrix4().extractRotation(camera.matrixWorld);
    const look=new THREE.Vector3(0,0,-1).applyMatrix4(rot).add(cw);c.position.set(cw.x,2*y-cw.y,cw.z);look.y=2*y-look.y;c.up.set(0,1,0).applyMatrix4(rot);c.up.y*=-1;c.lookAt(look);
    c.near=camera.near;c.far=camera.far;c.updateMatrixWorld();c.projectionMatrix.copy(camera.projectionMatrix);
    this.tm.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    // clip everything under the surface
    const pl=new THREE.Plane(new THREE.Vector3(0,1,0),-(y-.03)).applyMatrix4(c.matrixWorldInverse),cp=new THREE.Vector4(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant),pm=c.projectionMatrix,e=pm.elements;
    const q=new THREE.Vector4((Math.sign(cp.x)+e[8])/e[0],(Math.sign(cp.y)+e[9])/e[5],-1,(1+e[10])/e[14]);cp.multiplyScalar(2/cp.dot(q));e[2]=cp.x;e[6]=cp.y;e[10]=cp.z+1;e[14]=cp.w;
    c.projectionMatrixInverse.copy(pm).invert();
    this.mesh.visible=false;const old=renderer.getRenderTarget(),sh=renderer.shadowMap.autoUpdate;renderer.shadowMap.autoUpdate=false;renderer.setRenderTarget(this.rt);renderer.clear();renderer.render(scene,c);renderer.setRenderTarget(old);renderer.shadowMap.autoUpdate=sh;this.mesh.visible=true}
}
