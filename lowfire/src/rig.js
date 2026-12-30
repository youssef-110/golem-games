// Skeleton helper: sculpted body + bones + pose blending. Also flames and cloth.
import * as THREE from 'three';
import {sculpt,tube,loft} from './shape.js';
import {clay,U} from './clay.js';
export function makeRig(prims,bones,opt={}){// bones: [name,parentIndex,x,y,z] in model space
  const geo=opt.geo||sculpt(prims,{...opt,nb:bones.length});const B=bones.map(([n])=>{const b=new THREE.Bone();b.name=n;return b});
  bones.forEach(([,p,x,y,z],i)=>{if(p<0)B[i].position.set(x,y,z);else{B[p].add(B[i]);B[i].position.set(x-bones[p][2],y-bones[p][3],z-bones[p][4])}});
  const mat=opt.mat||clay(opt.clay||{});const m=new THREE.SkinnedMesh(geo,mat);m.add(B[0]);m.updateMatrixWorld(true);m.bind(new THREE.Skeleton(B));m.castShadow=m.receiveShadow=true;m.frustumCulled=false;
  const o={mesh:m,mat,geo,b:{},u:mat.userData.u,rest:B.map(b=>b.position.clone()),pose:{},cur:{}};B.forEach((b,i)=>{o.b[b.name]=b;o.cur[b.name]=[0,0,0];o.pose[b.name]=[0,0,0]});
  o.apply=(k)=>{for(const n in o.b){const c=o.cur[n],p=o.pose[n];for(let i=0;i<3;i++)c[i]+=(p[i]-c[i])*k;o.b[n].rotation.set(c[0],c[1],c[2])}};
  o.set=(n,x=0,y=0,z=0)=>{const p=o.pose[n];p[0]=x;p[1]=y;p[2]=z};o.zero=()=>{for(const n in o.pose)o.pose[n].fill(0)};return o}
const flameGeo=new THREE.PlaneGeometry(1,1).translate(0,.5,0);
export function flame(scale=1,c1='#ff7a1a',c2='#ffd27a'){const u={uA:{value:1},uS:{value:Math.random()*9},uC1:{value:new THREE.Color(c1)},uC2:{value:new THREE.Color(c2)}};
  const m=new THREE.Mesh(flameGeo,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{...U,...u},vertexShader:`varying vec2 v;uniform float uTime,uS;void main(){v=uv;vec4 o=modelMatrix*vec4(0.,0.,0.,1.);vec3 sc=vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),1.);vec3 r=normalize(vec3(viewMatrix[0].x,0.,viewMatrix[2].x)+vec3(1e-4,0.,0.));vec3 w=o.xyz+r*position.x*sc.x+vec3(0.,1.,0.)*position.y*sc.y;w.xz+=vec2(sin(uTime*7.+uS),cos(uTime*6.+uS))*.05*position.y*position.y*sc.y;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader:`varying vec2 v;uniform float uTime,uS,uA;uniform vec3 uC1,uC2;uniform mediump sampler3D uNoise;void main(){vec2 p=vec2((v.x-.5)*2.,v.y);float n=texture(uNoise,vec3(p.x*.16+uS,p.y*.22-uTime*.42,uTime*.12+uS)).a-.5;float n2=texture(uNoise,vec3(p.x*.4+uS,p.y*.5-uTime*.8,uTime*.2)).a-.5;float x=p.x+(n*1.5+n2*.5)*p.y;float w=.62*pow(max(1.-p.y,0.),.75)*smoothstep(-.05,.22,p.y);float d=w-abs(x);float a=smoothstep(.0,.22,d+n2*.18);float core=smoothstep(.12,.42,d-p.y*.12);vec3 c=mix(uC1,uC2,core)*(1.1+1.6*core);gl_FragColor=vec4(c*a*uA,1.);}`}));
  m.scale.set(scale*.7,scale,1);m.renderOrder=9;m.frustumCulled=false;m.userData.u=u;return m}
export class Scarf{// hanging cloth strip, moved by rope steps
  constructor(scene,{n=8,seg=.115,w=.13,color='#c22a1c'}={}){this.n=n;this.seg=seg;this.w=w;this.p=[...Array(n)].map(()=>new THREE.Vector3());this.o=this.p.map(v=>v.clone());const g=this.g=new THREE.BufferGeometry(),V=n*2,c=new THREE.Color(color);
    g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(V*3),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(V*3),3));const col=new Float32Array(V*3),am=new Float32Array(V*4);for(let i=0;i<V;i++){const k=.75+.35*(i>>1)/n;col.set([c.r*k,c.g*k,c.b*k],i*3);am[i*4+3]=1}g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setAttribute('aMat',new THREE.BufferAttribute(am,4));const ix=[];for(let i=0;i<n-1;i++){const a=i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}g.setIndex(ix);
    this.mesh=new THREE.Mesh(g,clay({double:true,scale:1.02}));this.mesh.castShadow=true;this.mesh.frustumCulled=false;scene.add(this.mesh);this.t=0}
  reset(a){for(let i=0;i<this.n;i++){this.p[i].copy(a);this.p[i].y-=i*this.seg;this.o[i].copy(this.p[i])}}
  update(dt,anchor,side,back,floor){this.t+=dt;if(this.p[0].distanceTo(anchor)>3)this.reset(anchor);const{p,o,n,seg}=this;p[0].copy(anchor);const dd=Math.min(dt,1/40);
    for(let i=1;i<n;i++){const v=p[i].clone().sub(o[i]).multiplyScalar(.955);o[i].copy(p[i]);p[i].add(v);p[i].y-=6.5*dd*dd;const w=Math.sin(this.t*2.3+i*.8)*.5+.9;p[i].x+=w*1.5*dd*dd*(i/n);p[i].z+=Math.cos(this.t*1.9+i)*1.4*dd*dd;p[i].addScaledVector(back,2.4*dd*dd)}
    for(let k=0;k<4;k++)for(let i=1;i<n;i++){const d=p[i].clone().sub(p[i-1]),l=d.length()||1;p[i].copy(p[i-1]).addScaledVector(d,seg/l);const dx=p[i].x-anchor.x,dz=p[i].z-anchor.z,df=dx*back.x+dz*back.z;if(df<.02&&i<5){p[i].addScaledVector(back,.02-df)}if(floor!=null&&p[i].y<floor+.03)p[i].y=floor+.03}
    const P=this.g.attributes.position.array,N=this.g.attributes.normal.array,t=new THREE.Vector3(),s=new THREE.Vector3(),nn=new THREE.Vector3();for(let i=0;i<n;i++){t.copy(p[Math.min(n-1,i+1)]).sub(p[Math.max(0,i-1)]).normalize();s.copy(side).addScaledVector(t,-side.dot(t)).normalize();const w=this.w*(.8+.35*i/n)*.5;nn.crossVectors(s,t);for(let q=0;q<2;q++){const e=q?w:-w,k=(i*2+q)*3;P[k]=p[i].x+s.x*e;P[k+1]=p[i].y+s.y*e;P[k+2]=p[i].z+s.z*e;N[k]=nn.x;N[k+1]=nn.y;N[k+2]=nn.z}}
    this.g.attributes.position.needsUpdate=this.g.attributes.normal.needsUpdate=true}}
