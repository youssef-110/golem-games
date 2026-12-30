// Seeded random, value noise, and the small 3D noise texture every clay surface shares.
import * as THREE from 'three';
export function rng(seed){let a=(seed*2654435761)>>>0||1;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const P=new Uint8Array(512);{const r=rng(77);const p=[...Array(256).keys()];for(let i=255;i>0;i--){const j=Math.floor(r()*(i+1));[p[i],p[j]]=[p[j],p[i]]}for(let i=0;i<512;i++)P[i]=p[i&255]}
const f=t=>t*t*t*(t*(t*6-15)+10),L=(a,b,t)=>a+(b-a)*t;
function g3(h,x,y,z){h&=15;const u=h<8?x:y,v=h<4?y:h===12||h===14?x:z;return((h&1)?-u:u)+((h&2)?-v:v)}
export function noise(x,y=0,z=0,per=256){
  const m=v=>((v%per)+per)%per;
  const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z);x-=X;y-=Y;z-=Z;
  const x0=m(X),x1=m(X+1),y0=m(Y),y1=m(Y+1),z0=m(Z),z1=m(Z+1),u=f(x),v=f(y),w=f(z);
  const h=(a,b,c)=>P[P[P[a&255]+(b&255)]+(c&255)];
  return L(L(L(g3(h(x0,y0,z0),x,y,z),g3(h(x1,y0,z0),x-1,y,z),u),L(g3(h(x0,y1,z0),x,y-1,z),g3(h(x1,y1,z0),x-1,y-1,z),u),v),
           L(L(g3(h(x0,y0,z1),x,y,z-1),g3(h(x1,y0,z1),x-1,y,z-1),u),L(g3(h(x0,y1,z1),x,y-1,z-1),g3(h(x1,y1,z1),x-1,y-1,z-1),u),v),w)}
export function fbm(x,y=0,z=0,o=4){let s=0,a=.5;for(let i=0;i<o;i++){s+=a*noise(x,y,z);x=x*2.03+11.3;y=y*2.03+5.1;z=z*2.03+7.7;a*=.5}return s}
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
export const lerp=L;
export const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
export const damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
export const angDiff=(a,b)=>{let d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d};

// rgb = gradient, a = value. One fetch gives a bump normal without screen derivatives.
export function noiseTexture3D(N=64){
  const v=new Float32Array(N*N*N),d=new Uint8Array(N*N*N*4);
  for(let z=0,i=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++,i++)
    v[i]=noise(x/8,y/8,z/8,8)*.72+noise(x/4+.5,y/4+.5,z/4+.5,16)*.28;
  const at=(x,y,z)=>v[((z+N)%N)*N*N+((y+N)%N)*N+(x+N)%N];
  for(let z=0,i=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++,i++){
    const c=(q)=>clamp(q*127*2.2+128,0,255);
    d[i*4]=c(at(x+1,y,z)-at(x-1,y,z));d[i*4+1]=c(at(x,y+1,z)-at(x,y-1,z));d[i*4+2]=c(at(x,y,z+1)-at(x,y,z-1));d[i*4+3]=clamp(v[i]*200+128,0,255)}
  const t=new THREE.Data3DTexture(d,N,N,N);t.format=THREE.RGBAFormat;t.wrapS=t.wrapT=t.wrapR=THREE.RepeatWrapping;
  t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.unpackAlignment=1;t.needsUpdate=true;return t}

// Paving: rounded cells. jitter 0 = hexagon tiles, 1 = cobbles. rg = normal, b = height, a = cell id
export function pavingTexture(cells,jitter,groove,round,seed,N=512){
  const r=rng(seed),pts=[];
  for(let j=0;j<cells;j++)for(let i=0;i<cells;i++)pts.push([(i+(j%2)*.5+.25+(r()-.5)*jitter)/cells,(j+.5+(r()-.5)*jitter)/cells,r()]);
  const H=new Float32Array(N*N),ID=new Float32Array(N*N);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=x/N,v=y/N,cj=Math.floor(v*cells);let a=9,b=9,id=0;
    const ci=Math.floor(u*cells);
    for(let dj=-2;dj<=2;dj++)for(let di=-2;di<=2;di++){const J=(cj+dj+cells)%cells,I=(ci+di+cells)%cells,p=pts[J*cells+I];
      let dx=Math.abs(p[0]-u);dx=Math.min(dx,1-dx);let dy=Math.abs(p[1]-v);dy=Math.min(dy,1-dy);const q=Math.hypot(dx,dy)*cells;
      if(q<a){b=a;a=q;id=p[2]}else if(q<b&&q>a)b=q}
    const e=b-a;H[y*N+x]=smooth(groove*.35,groove+round,e)*(1-a*a*.5*round);ID[y*N+x]=id}
  const d=new Uint8Array(N*N*4);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,h=(X,Y)=>H[((Y+N)%N)*N+(X+N)%N];
    d[i*4]=clamp((h(x+1,y)-h(x-1,y))*N/cells*.09*127+128,0,255);d[i*4+1]=clamp((h(x,y+1)-h(x,y-1))*N/cells*.09*127+128,0,255);d[i*4+2]=H[i]*255;d[i*4+3]=ID[i]*255}
  const t=new THREE.DataTexture(d,N,N);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t}
