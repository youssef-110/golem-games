// One place: ground, walls to walk on or bump into, batched static geometry, lamps.
import * as THREE from 'three';
import {noise,fbm,clamp,lerp,smooth} from './noise.js';
import {merge} from './shape.js';
import {clay,U} from './clay.js';
const DEEP=-5;
export class Level{
  constructor(o){this.o=o;this.x0=o.x0;this.z0=o.z0;this.w=o.w;this.d=o.d;this.cell=.5;this.water=o.water??0;this.nx=o.w*2+1;this.nz=o.d*2+1;
    this.H=new Float32Array(this.nx*this.nz).fill(DEEP);this.K=new Float32Array(this.nx*this.nz);this.S=new Float32Array(this.nx*this.nz).fill(99);
    this.paths=[];this.batch=new Map();this.cols=[];this.grid=new Map();this.lights=[];this.group=new THREE.Group();this.dyn=[];this.halos=[];this.wind=[];this.spawn={x:0,z:0,r:0}}
  // pts: [x,z,height,halfwidth]; soft: bank width; pave 0..1
  path(pts,{bank=1.6,pave=1,rough=.10,close=false}={}){for(let i=0;i<pts.length-(pts.length>1?1:0);i++)this.paths.push({a:pts[i],b:pts[i+1]||pts[i],bank,pave,rough});return this}
  island(x,z,h,r,o={}){return this.path([[x,z,h,r]],o)}
  buildTerrain(){const{nx,nz,H,K,S}=this;
    for(const p of this.paths){const[ax,az,ah,aw]=p.a,[bx,bz,bh,bw]=p.b,m=Math.max(aw,bw)+p.bank*4+3;
      const i0=clamp(Math.floor((Math.min(ax,bx)-m-this.x0)*2),0,nx-1),i1=clamp(Math.ceil((Math.max(ax,bx)+m-this.x0)*2),0,nx-1),j0=clamp(Math.floor((Math.min(az,bz)-m-this.z0)*2),0,nz-1),j1=clamp(Math.ceil((Math.max(az,bz)+m-this.z0)*2),0,nz-1);
      const dx=bx-ax,dz=bz-az,l2=dx*dx+dz*dz||1e-6;
      for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const x=this.x0+i*.5,z=this.z0+j*.5,t=clamp(((x-ax)*dx+(z-az)*dz)/l2);
        const wob=noise(x*.22,3.3,z*.22)*1.5+noise(x*.6,1,z*.6)*.5;const d=Math.hypot(x-ax-dx*t,z-az-dz*t)-lerp(aw,bw,t)+wob*Math.min(1,p.bank*.5);
        const top=lerp(ah,bh,t),k=clamp(1-d/p.bank);const q=j*nx+i;if(d<S[q])S[q]=d;
        let y=d<=0?top:lerp(DEEP,top,smooth(0,1,clamp(1-d/(p.bank*(1+.35*(top-DEEP-4))))));y+=noise(x*.5,7,z*.5)*p.rough*(d<0?1:2.5);
        if(y>H[q]){H[q]=y;K[q]=p.pave*smooth(.9,-1.1,d)}}}
    return this}
  hAt(x,z){const u=clamp((x-this.x0)*2,0,this.nx-1.001),v=clamp((z-this.z0)*2,0,this.nz-1.001),i=u|0,j=v|0,f=u-i,g=v-j,H=this.H,n=this.nx,q=j*n+i;
    return (H[q]*(1-f)+H[q+1]*f)*(1-g)+(H[q+n]*(1-f)+H[q+n+1]*f)*g}
  sd(x,z){const i=clamp(Math.round((x-this.x0)*2),0,this.nx-1),j=clamp(Math.round((z-this.z0)*2),0,this.nz-1);return this.S[j*this.nx+i]}
  add(g,x=0,y=0,z=0,ry=0,s=1,rx=0,rz=0,tint=null){const key=Math.floor(x/22)+','+Math.floor(z/22);if(!this.batch.has(key))this.batch.set(key,[]);
    const m=new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),Array.isArray(s)?new THREE.Vector3(...s):new THREE.Vector3(s,s,s));
    this.batch.get(key).push([g,m,tint]);return this}
  // --- colliders. type box: hw,hd,rot, y0,y1 (y2 = height at +z end for ramps). type cyl: r
  col(c){c.y0=c.y0??-9;c.y2=c.y2??c.y1;c.R=c.r??Math.hypot(c.hw,c.hd);if(c.rot!=null||c.hw){c.rot=c.rot||0;c.cs=Math.cos(c.rot);c.sn=Math.sin(c.rot)}c.on=true;this.cols.push(c);
    for(let i=Math.floor((c.x-c.R-1)/6);i<=Math.floor((c.x+c.R+1)/6);i++)for(let j=Math.floor((c.z-c.R-1)/6);j<=Math.floor((c.z+c.R+1)/6);j++){const k=i*4096+j;let l=this.grid.get(k);if(!l)this.grid.set(k,l=[]);l.push(c)}return c}
  near(x,z){return this.grid.get(Math.floor(x/6)*4096+Math.floor(z/6))||[]}
  box(x,z,hw,hd,rot,y0,y1,o={}){return this.col({x,z,hw,hd,rot,y0,y1,...o})}
  cyl(x,z,r,y0,y1,o={}){return this.col({x,z,r,y0,y1,...o})}
  local(c,x,z){const dx=x-c.x,dz=z-c.z;return[dx*c.cs-dz*c.sn,dx*c.sn+dz*c.cs]}
  topOf(c,x,z){if(c.y2===c.y1||c.r!=null)return c.y1;const l=this.local(c,x,z);return lerp(c.y1,c.y2,clamp((l[1]+c.hd)/(2*c.hd)))}
  ground(x,z,y,step=.45,rad=.12){let best=this.hAt(x,z),hit=null;
    for(const c of this.near(x,z)){if(!c.on||c.wall)continue;let inside;if(c.r!=null)inside=Math.hypot(x-c.x,z-c.z)<c.r+rad;else{const l=this.local(c,x,z);inside=Math.abs(l[0])<c.hw+rad&&Math.abs(l[1])<c.hd+rad}
      if(!inside)continue;const t=this.topOf(c,x,z);if(t<=y+step&&t>best){best=t;hit=c}}
    this.hit=hit;return best}
  push(p,r,h=1.2,step=.45){let touched=false;for(let it=0;it<2;it++)for(const c of this.near(p.x,p.z)){if(!c.on||c.y0>p.y+h)continue;if(!c.wall&&this.topOf(c,p.x,p.z)<=p.y+step)continue;if(c.wall&&c.y1<p.y)continue;
      if(c.r!=null){const dx=p.x-c.x,dz=p.z-c.z,d=Math.hypot(dx,dz),m=c.r+r;if(d<m){const k=d>1e-4?m/d:0;p.x=c.x+(k?dx*k:m);p.z=c.z+dz*k;touched=true}}
      else{const l=this.local(c,p.x,p.z),qx=clamp(l[0],-c.hw,c.hw),qz=clamp(l[1],-c.hd,c.hd);let dx=l[0]-qx,dz=l[1]-qz,d=Math.hypot(dx,dz),nx,nz;
        if(d>=r)continue;if(d>1e-5){nx=qx+dx/d*r;nz=qz+dz/d*r}else{const ex=c.hw-Math.abs(l[0]),ez=c.hd-Math.abs(l[1]);nx=l[0];nz=l[1];if(ex<ez)nx=Math.sign(l[0]||1)*(c.hw+r);else nz=Math.sign(l[1]||1)*(c.hd+r)}
        p.x=c.x+nx*c.cs+nz*c.sn;p.z=c.z-nx*c.sn+nz*c.cs;touched=true}}
    return touched}
  blocked(x,y,z,pad=.15){if(this.hAt(x,z)>y-.1)return true;for(const c of this.near(x,z)){if(!c.on||c.see||y<c.y0||y>this.topOf(c,x,z)+pad)continue;
      if(c.r!=null){if(Math.hypot(x-c.x,z-c.z)<c.r+pad)return true}else{const l=this.local(c,x,z);if(Math.abs(l[0])<c.hw+pad&&Math.abs(l[1])<c.hd+pad)return true}}return false}
  light(x,y,z,color='#ff9a44',i=10,range=11,o={}){const l={x,y,z,color:new THREE.Color(color),i,range,on:1,halo:1.6,...o};this.lights.push(l);return l}
  terrainMesh(){const mat=clay({terrain:true});mat.envMapIntensity=.7;const C=44;const out=[];
    for(let cz=0;cz<this.nz-1;cz+=C)for(let cx=0;cx<this.nx-1;cx+=C){const w=Math.min(C,this.nx-1-cx),d=Math.min(C,this.nz-1-cz);let any=false;
      for(let j=0;j<=d&&!any;j++)for(let i=0;i<=w;i++)if(this.H[(cz+j)*this.nx+cx+i]>this.water-3.2){any=true;break}
      if(!any)continue;const n=(w+1)*(d+1),pos=new Float32Array(n*3),nor=new Float32Array(n*3),col=new Float32Array(n*3),am=new Float32Array(n*4),idx=[];
      const h=(i,j)=>this.H[clamp(j,0,this.nz-1)*this.nx+clamp(i,0,this.nx-1)];let k=0;
      for(let j=0;j<=d;j++)for(let i=0;i<=w;i++,k++){const I=cx+i,J=cz+j,y=h(I,J);pos.set([this.x0+I*.5,y,this.z0+J*.5],k*3);const a=h(I-1,J)-h(I+1,J),b=h(I,J-1)-h(I,J+1),l=Math.hypot(a,2,b);nor.set([a/l*1,1*2/l,b/l],k*3);
        const curv=clamp(1+(y*4-h(I-1,J)-h(I+1,J)-h(I,J-1)-h(I,J+1))*.35,.55,1.15);col.set([curv,curv,curv],k*3);am.set([this.K[J*this.nx+I]*clamp(1.6-l*.25*0-Math.hypot(a,b)*.6),0,0,curv],k*4)}
      for(let j=0;j<d;j++)for(let i=0;i<w;i++){const a=j*(w+1)+i,b=a+1,c=a+w+1,e=c+1;(i+j)&1?idx.push(a,c,b,b,c,e):idx.push(a,c,e,a,e,b)}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setAttribute('aMat',new THREE.BufferAttribute(am,4));g.setIndex(idx);
      const m=new THREE.Mesh(g,mat);m.receiveShadow=true;m.castShadow=false;this.group.add(m);out.push(m)}
    return out}
  hTexture(){const d=new Uint16Array(this.nx*this.nz);for(let i=0;i<d.length;i++)d[i]=THREE.DataUtils.toHalfFloat(this.H[i]);const t=new THREE.DataTexture(d,this.nx,this.nz,THREE.RedFormat,THREE.HalfFloatType);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;this.hTex=t;return t}
  finish(){this.terrainMesh();const mat=this.mat=clay();
    for(const[,list]of this.batch){let nv=0,ni=0;for(const[g]of list){nv+=g.attributes.position.count;ni+=g.index.count}
      const P=new Float32Array(nv*3),N=new Float32Array(nv*3),C=new Float32Array(nv*3),M=new Float32Array(nv*4),I=new Uint32Array(ni);let a=0,b=0;const nm=new THREE.Matrix3();
      for(const[g,m,t]of list){const p=g.attributes.position.array,n=g.attributes.normal.array,c=g.attributes.color.array,e=m.elements;nm.getNormalMatrix(m);const q=nm.elements,cnt=p.length/3;
        for(let i=0;i<cnt;i++){const x=p[i*3],y=p[i*3+1],z=p[i*3+2],o=(a+i)*3;P[o]=e[0]*x+e[4]*y+e[8]*z+e[12];P[o+1]=e[1]*x+e[5]*y+e[9]*z+e[13];P[o+2]=e[2]*x+e[6]*y+e[10]*z+e[14];
          const X=n[i*3],Y=n[i*3+1],Z=n[i*3+2];let nx=q[0]*X+q[3]*Y+q[6]*Z,ny=q[1]*X+q[4]*Y+q[7]*Z,nz=q[2]*X+q[5]*Y+q[8]*Z;const l=Math.hypot(nx,ny,nz)||1;N[o]=nx/l;N[o+1]=ny/l;N[o+2]=nz/l;
          C[o]=c[i*3]*(t?t[0]:1);C[o+1]=c[i*3+1]*(t?t[1]:1);C[o+2]=c[i*3+2]*(t?t[2]:1)}
        M.set(g.attributes.aMat.array,a*4);const ix=g.index.array;for(let i=0;i<ix.length;i++)I[b+i]=ix[i]+a;a+=cnt;b+=ix.length}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setAttribute('aMat',new THREE.BufferAttribute(M,4));g.setIndex(new THREE.BufferAttribute(I,1));
      const mesh=new THREE.Mesh(g,mat);mesh.castShadow=mesh.receiveShadow=true;this.group.add(mesh)}
    this.batch.clear();this.hTexture();return this}
  use(){U.uHMap.value=this.hTex;U.uHBox.value.set(this.x0-.25,this.z0-.25,this.nx*.5,this.nz*.5);U.uWater.value=this.water}
  dispose(){this.group.traverse(o=>{if(o.isMesh||o.isPoints){o.geometry?.dispose();if(o.material?.dispose)o.material.dispose()}});this.hTex?.dispose()}
}
