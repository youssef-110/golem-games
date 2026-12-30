// Everything in the world is shaped here: lofted vessels, rolled coils, slabs, and sculpted (SDF) bodies.
import * as THREE from 'three';
import {noise,clamp,smooth} from './noise.js';
const _c=new THREE.Color();
export const hex=h=>{if(Array.isArray(h))return h;_c.set(h);return[_c.r,_c.g,_c.b]};
export const mixc=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
function geom(pos,nor,col,mat,idx){const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(pos),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(nor),3));
  g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(col),3));g.setAttribute('aMat',new THREE.BufferAttribute(new Float32Array(mat),4));g.setIndex(idx);return g}
// grid of points with wrap in u; normals from neighbours
function gridMesh(P,rows,segs,C,M){
  const pos=[],nor=[],col=[],mat=[],idx=[];const at=(i,j)=>P[clamp(i,0,rows-1)][((j%segs)+segs)%segs];
  for(let i=0;i<rows;i++)for(let j=0;j<=segs;j++){const p=at(i,j),a=at(i+1,j),b=at(i-1,j),c=at(i,j+1),d=at(i,j-1);
    let ux=a[0]-b[0],uy=a[1]-b[1],uz=a[2]-b[2],vx=c[0]-d[0],vy=c[1]-d[1],vz=c[2]-d[2];
    let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,l=Math.hypot(nx,ny,nz);
    if(l<1e-7){const s=i<rows/2?-1:1;nx=0;ny=s;nz=0;l=1}
    pos.push(p[0],p[1],p[2]);nor.push(nx/l,ny/l,nz/l);const cc=C(i,j%segs);col.push(cc[0],cc[1],cc[2]);const m=M(i,j%segs);mat.push(m[0],m[1],m[2],m[3])}
  const w=segs+1;for(let i=0;i<rows-1;i++)for(let j=0;j<segs;j++){const a=i*w+j,b=a+1,c=a+w,d=c+1;idx.push(a,c,b,b,c,d)}
  return geom(pos,nor,col,mat,idx)}
/* rings: [{y,r,x,z,c,g,e,p,ao}] bottom to top; superellipse section a,b,n */
export function loft(rings,{segs=24,a=1,b=1,n=2,disp=null,twist=0}={}){
  let last={x:0,z:0,c:[.5,.5,.5],g:0,e:0,p:0,ao:1};
  const R=rings.map(q=>{last={...last,...q};if(q.c)last.c=hex(q.c);return last});
  const P=R.map((q,i)=>{const row=[];for(let j=0;j<segs;j++){const t=j/segs*Math.PI*2+twist*i,cs=Math.cos(t),sn=Math.sin(t);
    let rr=Math.pow(Math.pow(Math.abs(cs/a),n)+Math.pow(Math.abs(sn/b),n),-1/n)*q.r;let y=q.y;
    if(disp){const d=disp(t,i,q);if(Array.isArray(d)){rr+=d[0];y+=d[1]}else rr+=d}
    row.push([q.x+cs*rr,y,q.z+sn*rr])}return row});
  return gridMesh(P,R.length,segs,i=>R[i].c,i=>[R[i].g,R[i].e,R[i].p,R[i].ao])}
export const sect=(t,a,b,n)=>Math.pow(Math.pow(Math.abs(Math.cos(t)/a),n)+Math.pow(Math.abs(Math.sin(t)/b),n),-1/n);
// smooth profile through control points, evenly refined
export function profile(pts,steps=5){const out=[];const keys=['y','r','g','p','ao','x','z'];
  const P=pts.map(p=>({g:0,p:0,ao:1,x:0,z:0,e:0,...p,c:p.c?hex(p.c):null}));for(let i=1;i<P.length;i++)if(!P[i].c)P[i].c=P[i-1].c;
  for(let i=0;i<P.length-1;i++){const p0=P[Math.max(0,i-1)],p1=P[i],p2=P[i+1],p3=P[Math.min(P.length-1,i+2)];
    for(let s=0;s<steps;s++){const t=s/steps,o={e:p1.e,c:mixc(p1.c,p2.c,t)};
      for(const k of keys){const lin=k==='g'||k==='p'||k==='ao'||p1.sharp||p2.sharp;
        o[k]=lin?p1[k]+(p2[k]-p1[k])*t:.5*((2*p1[k])+(-p0[k]+p2[k])*t+(2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*t*t+(-p0[k]+3*p1[k]-3*p2[k]+p3[k])*t*t*t)}
      o.r=Math.max(o.r,.0001);out.push(o)}}
  out.push(P[P.length-1]);return out}
export const vessel=(pts,o={})=>loft(profile(pts,o.steps||5),o);
/* rolled coil along points [[x,y,z]..], radius number or fn(t) */
export function tube(pts,rad,{segs=8,c='#8a6a50',g=0,e=0,p=0,ao=1,cap=true,close=false,flat=1}={}){
  const V=pts.map(p=>new THREE.Vector3(...p)),n=V.length,T=[],cc=hex(c);
  for(let i=0;i<n;i++){const a=V[close?(i-1+n)%n:Math.max(0,i-1)],b=V[close?(i+1)%n:Math.min(n-1,i+1)];T.push(b.clone().sub(a).normalize())}
  let N=new THREE.Vector3(0,1,0);if(Math.abs(T[0].y)>.9)N.set(1,0,0);N.sub(T[0].clone().multiplyScalar(N.dot(T[0]))).normalize();
  const rows=[];const rf=typeof rad==='function'?rad:()=>rad;
  const push=(o,t,r)=>{N.sub(t.clone().multiplyScalar(N.dot(t))).normalize();const B=t.clone().cross(N),row=[];
    for(let j=0;j<segs;j++){const a=-j/segs*Math.PI*2,x=Math.cos(a)*r,y=Math.sin(a)*r*flat;row.push([o.x+N.x*x+B.x*y,o.y+N.y*x+B.y*y,o.z+N.z*x+B.z*y])}rows.push(row)};
  if(cap&&!close){const r=rf(0);push(V[0].clone().addScaledVector(T[0],-r*.5),T[0],r*.02);push(V[0].clone().addScaledVector(T[0],-r*.35),T[0],r*.7)}
  for(let i=0;i<n;i++)push(V[i],T[i],rf(i/(n-1)));
  if(close)rows.push(rows[0]);
  if(cap&&!close){const r=rf(1);push(V[n-1].clone().addScaledVector(T[n-1],r*.35),T[n-1],r*.7);push(V[n-1].clone().addScaledVector(T[n-1],r*.5),T[n-1],r*.02)}
  return gridMesh(rows,rows.length,segs,()=>cc,()=>[g,e,p,ao])}
export const ringPts=(r,n=18,f)=>[...Array(n).keys()].map(i=>{const a=i/n*Math.PI*2;return f?f(a,r):[Math.cos(a)*r,Math.sin(a)*r,0]});
/* soft hand-cut slab, centred, w×h×d */
export function slab(w,h,d,{c='#7a5a44',g=0,p=0,e=0,segs=16,n=7,bev=.05,ao=1,wob=0}={}){
  const b=Math.min(bev,h*.45),k=1-b*1.6/Math.min(w,d)*1.2,C=hex(c);const s=Math.max(.6,k);
  return loft([{y:-h/2,r:.001,c:C,g,p,e,ao:ao*.7},{y:-h/2,r:s},{y:-h/2+b,r:1},{y:h/2-b,r:1,ao},{y:h/2,r:s},{y:h/2,r:.001}],{segs,a:w/2,b:d/2,n,disp:wob?(t,i)=>noise(Math.cos(t)*2+w*7,i,Math.sin(t)*2+d*9)*wob:null})}
export function xf(g,x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1){const m=new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),Array.isArray(s)?new THREE.Vector3(...s):new THREE.Vector3(s,s,s));return g.clone().applyMatrix4(m)}
export function merge(list){let nv=0,ni=0;const skin=list[0].attributes.skinIndex;for(const g of list){nv+=g.attributes.position.count;ni+=g.index.count}
  const names=[['position',3],['normal',3],['color',3],['aMat',4]],o=new THREE.BufferGeometry();const I=new Uint32Array(ni);
  for(const[n,s]of names){const A=new Float32Array(nv*s);let k=0;for(const g of list){A.set(g.attributes[n].array,k);k+=g.attributes[n].array.length}o.setAttribute(n,new THREE.BufferAttribute(A,s))}
  let a=0,b=0;for(const g of list){const ix=g.index.array;for(let i=0;i<ix.length;i++)I[a+i]=ix[i]+b;a+=ix.length;b+=g.attributes.position.count}
  o.setIndex(new THREE.BufferAttribute(I,1));return o}
export function tint(g,c,k=1){c=hex(c);const a=g.attributes.color.array;for(let i=0;i<a.length;i+=3){a[i]*=1+(c[0]-1)*k;a[i+1]*=1+(c[1]-1)*k;a[i+2]*=1+(c[2]-1)*k}return g}

/* ---------- sculpting: smooth-blended solids -> surface nets mesh, with bone weights ---------- */
// prim: {t:'s' sphere | 'c' capsule(a,b,r,r2) | 'e' ellipsoid(a,rad[3],rot) | 'b' round box(a,half[3],r,rot) | 'o' torus(a,R,r,axis)}, col,g,e,p,b(bone),sub,k
const V3=THREE.Vector3;
function prep(p){p.col=hex(p.col||'#b08060');p.k=p.k??.08;p.g=p.g||0;p.e=p.e||0;p.p=p.p||0;p.b=p.b||0;
  if(p.rot){p.m=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...p.rot)).transpose().elements}
  if(p.t==='c'){p.r2=p.r2??p.r;p.ba=[p.bb[0]-p.a[0],p.bb[1]-p.a[1],p.bb[2]-p.a[2]];p.l2=p.ba[0]**2+p.ba[1]**2+p.ba[2]**2||1e-6}return p}
function dist(p,x,y,z){let X=x-p.a[0],Y=y-p.a[1],Z=z-p.a[2];
  if(p.t==='s')return Math.sqrt(X*X+Y*Y+Z*Z)-p.r;
  if(p.t==='c'){const h=clamp((X*p.ba[0]+Y*p.ba[1]+Z*p.ba[2])/p.l2);return Math.hypot(X-p.ba[0]*h,Y-p.ba[1]*h,Z-p.ba[2]*h)-(p.r+(p.r2-p.r)*h)}
  if(p.m){const m=p.m,a=m[0]*X+m[4]*Y+m[8]*Z,b=m[1]*X+m[5]*Y+m[9]*Z,c=m[2]*X+m[6]*Y+m[10]*Z;X=a;Y=b;Z=c}
  if(p.t==='e'){const[a,b,c]=p.rad,k0=Math.sqrt((X/a)**2+(Y/b)**2+(Z/c)**2),k1=Math.sqrt((X/a/a)**2+(Y/b/b)**2+(Z/c/c)**2);return k1<1e-9?-Math.min(a,b,c):k0*(k0-1)/k1}
  if(p.t==='b'){const[a,b,c]=p.half,r=p.r,q=Math.abs(X)-a+r,w=Math.abs(Y)-b+r,e=Math.abs(Z)-c+r;return Math.hypot(Math.max(q,0),Math.max(w,0),Math.max(e,0))+Math.min(Math.max(q,w,e),0)-r}
  if(p.t==='o'){const ax=p.axis||'y';if(ax==='x')[X,Y]=[Y,X];if(ax==='z')[Z,Y]=[Y,Z];return Math.hypot(Math.hypot(X,Z)-p.R,Y)-p.r}}
export function sculpt(prims,{cell=.03,pad=.1,bump=0,bf=6,nb=0}={}){
  prims=prims.map(prep);const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
  for(const p of prims){if(p.sub)continue;const pts=p.t==='c'?[p.a,p.bb]:[p.a];const r=p.t==='e'?Math.max(...p.rad):p.t==='b'?Math.hypot(...p.half):p.t==='o'?p.R+p.r:Math.max(p.r,p.r2||0);
    for(const q of pts)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],q[i]-r-pad);hi[i]=Math.max(hi[i],q[i]+r+pad)}}
  const n=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/cell)+1),[nx,ny,nz]=n,F=new Float32Array(nx*ny*nz);
  const f=(x,y,z)=>{let d=1e3;for(const p of prims){const q=dist(p,x,y,z);if(p.sub){const k=p.k,h=clamp(.5-.5*(d+q)/k);d=d+(-q-d)*h+k*h*(1-h)}else{const k=p.k,h=clamp(.5+.5*(d-q)/k);d=d+(q-d)*h-k*h*(1-h)}}
    if(bump)d+=noise(x*bf,y*bf,z*bf)*bump;return d};
  const B=4,R=cell*B*1.0;
  for(let bz=0;bz<nz;bz+=B)for(let by=0;by<ny;by+=B)for(let bx=0;bx<nx;bx+=B){
    const c=f(lo[0]+(bx+1.5)*cell,lo[1]+(by+1.5)*cell,lo[2]+(bz+1.5)*cell),skip=Math.abs(c)>R*1.6+.02;
    for(let z=bz;z<Math.min(nz,bz+B);z++)for(let y=by;y<Math.min(ny,by+B);y++)for(let x=bx;x<Math.min(nx,bx+B);x++)F[(z*ny+y)*nx+x]=skip?c:f(lo[0]+x*cell,lo[1]+y*cell,lo[2]+z*cell)}
  const id=new Int32Array(F.length).fill(-1),pos=[],nor=[],col=[],mat=[],si=[],sw=[],idx=[];const I=(x,y,z)=>(z*ny+y)*nx+x;
  const E=[[0,1],[0,2],[0,4],[1,3],[1,5],[2,3],[2,6],[3,7],[4,5],[4,6],[5,7],[6,7]];
  for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
    const v=[];let s=0;for(let i=0;i<8;i++){const q=F[I(x+(i&1),y+(i>>1&1),z+(i>>2))];v.push(q);if(q<0)s++}
    if(s===0||s===8)continue;let a=0,b=0,c=0,m=0;
    for(const[i,j]of E)if((v[i]<0)!==(v[j]<0)){const t=v[i]/(v[i]-v[j]);a+=(i&1)+((j&1)-(i&1))*t;b+=(i>>1&1)+((j>>1&1)-(i>>1&1))*t;c+=(i>>2)+((j>>2)-(i>>2))*t;m++}
    const X=lo[0]+(x+a/m)*cell,Y=lo[1]+(y+b/m)*cell,Z=lo[2]+(z+c/m)*cell;id[I(x,y,z)]=pos.length/3;pos.push(X,Y,Z);
    const e=cell*.7,gx=f(X+e,Y,Z)-f(X-e,Y,Z),gy=f(X,Y+e,Z)-f(X,Y-e,Z),gz=f(X,Y,Z+e)-f(X,Y,Z-e),l=Math.hypot(gx,gy,gz)||1;nor.push(gx/l,gy/l,gz/l);
    // colour of the solids nearby, weights of their bones
    let W=0,C=[0,0,0],M=[0,0,0];const bw=new Map();
    for(const p of prims){const q=Math.abs(dist(p,X,Y,Z)),kk=p.sub?p.k*.35:p.k*.45+.004,w=Math.exp(-q/kk*(p.hard||1.6))*(p.sub?1.5:1)+1e-9;
      W+=w;for(let i=0;i<3;i++)C[i]+=p.col[i]*w;M[0]+=p.g*w;M[1]+=p.e*w;M[2]+=p.p*w;if(!p.sub||p.b){const bwv=Math.exp(-q/(p.k*.9+.02));bw.set(p.b,Math.max(bw.get(p.b)||0,bwv))}}
    col.push(C[0]/W,C[1]/W,C[2]/W);mat.push(M[0]/W,M[1]/W,M[2]/W,1);
    if(nb){const l=[...bw].sort((a,b)=>b[1]-a[1]).slice(0,4);while(l.length<4)l.push([0,0]);const t=l.reduce((s,q)=>s+q[1],0)||1;for(const q of l){si.push(q[0]);sw.push(q[1]/t)}}}
  for(let z=1;z<nz-1;z++)for(let y=1;y<ny-1;y++)for(let x=1;x<nx-1;x++){const s=F[I(x,y,z)]<0;
    const q=(a,b,c,d,r)=>{if(a<0||b<0||c<0||d<0)return;r?idx.push(a,b,c,a,c,d):idx.push(a,c,b,a,d,c)};
    if(s!==(F[I(x+1,y,z)]<0))q(id[I(x,y-1,z-1)],id[I(x,y,z-1)],id[I(x,y,z)],id[I(x,y-1,z)],s);
    if(s!==(F[I(x,y+1,z)]<0))q(id[I(x-1,y,z-1)],id[I(x-1,y,z)],id[I(x,y,z)],id[I(x,y,z-1)],s);
    if(s!==(F[I(x,y,z+1)]<0))q(id[I(x-1,y-1,z)],id[I(x,y-1,z)],id[I(x,y,z)],id[I(x-1,y,z)],s)}
  const g=geom(pos,nor,col,mat,idx);
  if(nb){g.setAttribute('skinIndex',new THREE.BufferAttribute(new Uint16Array(si),4));g.setAttribute('skinWeight',new THREE.BufferAttribute(new Float32Array(sw),4))}
  return g}
export {smooth};
