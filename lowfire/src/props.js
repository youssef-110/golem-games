// The things a pottery town is made of. Every maker returns {g: geometry, ...sizes}.
import {noise,rng,lerp,clamp} from './noise.js';
import {loft,vessel,tube,slab,xf,merge,hex,mixc,sect,profile,ringPts,sculpt} from './shape.js';
export const C={buff:'#b9a184',cream:'#d9cbb0',grey:'#8f8d8c',terra:'#a8552f',ochre:'#b98a45',umber:'#5d4434',soot:'#2c2726',wood:'#6b4e3a',woodD:'#46342a',
  cobalt:'#1f3f9c',celadon:'#6fae94',teal:'#1f7a78',tenmoku:'#3a1c12',copper:'#9c2f26',shino:'#e6d6c4',jade:'#2f8f6a',plum:'#5c2f55',honey:'#c98a2c',ice:'#9cc6d6',moss:'#4d6b34',gold:'#f0b040'};
const cache=new Map();export const memo=(k,f)=>{if(!cache.has(k))cache.set(k,f());return cache.get(k)};

/* ---- pots ---- */
const POTS={
  jar:[[0,.30],[.12,.42],[.45,.55],[.8,.46],[.98,.24],[1.06,.23],[1.16,.32]],
  amphora:[[0,.10],[.1,.16],[.5,.42],[.95,.40],[1.25,.17],[1.5,.15],[1.62,.25]],
  bowl:[[0,.2],[.05,.2],[.09,.28],[.25,.5],[.36,.58]],
  bottle:[[0,.24],[.1,.33],[.4,.4],[.7,.26],[.9,.1],[1.25,.085],[1.35,.14]],
  crock:[[0,.46],[.08,.52],[.6,.56],[.86,.5],[.9,.56],[.98,.57]],
  cup:[[0,.14],[.04,.17],[.22,.2],[.36,.22]],
  moon:[[0,.2],[.1,.34],[.5,.62],[.9,.42],[1.02,.22],[1.12,.24]]};
export function pot(kind,seed=1){return memo('pot'+kind+seed,()=>{const r=rng(seed*7+kind.length*31),P=POTS[kind],glz=[C.cobalt,C.celadon,C.teal,C.tenmoku,C.copper,C.jade,C.honey,C.ice][Math.floor(r()*8)],raw=[C.buff,C.terra,C.grey,C.ochre][Math.floor(r()*4)];
  const top=P[P.length-1][0],line=.3+r()*.35;const pts=[{y:0,r:.001,c:raw,p:1,ao:.6}];
  for(const[y,q]of P){const t=y/top;pts.push({y,r:q,c:mixc(hex(raw),hex(glz),clamp((t-line)*5+.5)),g:clamp((t-line)*2.6+.5,0.03,.97),p:.8,ao:lerp(.75,1,t)})}
  const L=P[P.length-1];pts.push({y:L[0]+.03,r:L[1]-.02,c:glz,g:.9});pts.push({y:L[0]-.04,r:L[1]-.07,c:glz,g:.9,ao:.7});
  const deep=kind==='bowl'||kind==='cup'?.08:L[0]*.55;pts.push({y:deep,r:Math.max(.05,L[1]-.1),c:C.soot,g:.4,ao:.25});pts.push({y:deep,r:.001,c:C.soot,g:.4,ao:.2});
  const list=[vessel(pts,{segs:20,steps:3,disp:(t,i)=>noise(Math.cos(t)+seed,i*.13,Math.sin(t))*.03})];
  if(kind==='amphora')for(const s of[0,Math.PI])list.push(xf(tube([[.38,1.0,0],[.52,1.15,0],[.44,1.36,0],[.16,1.44,0]],.045,{c:glz,g:.9,segs:6}),0,0,0,0,s));
  return merge(list)})}
export const POTK=Object.keys(POTS);

/* ---- roof hat with rows of hand-pressed tiles ---- */
function hat({a,b,n,h,rows=9,c,c2,over=.45,curl=0,k=9,seed=1,p=1.25}){
  const R=[],cc=hex(c),dd=hex(c2||c);R.push({y:-.10,r:.001,c:C.woodD,ao:.5});R.push({y:-.12,r:.80,c:C.woodD,ao:.4});R.push({y:-.16,r:1+over*.3,c:C.woodD,ao:.35});
  for(let i=0;i<rows;i++){const t=i/rows,t1=(i+1)/rows,q=u=>(1+over*.32)*Math.pow(1-u,p)+.045*(1-u)+.03,Y=u=>h*u;const cx=u=>curl*u*u*u*h;
    const col=mixc(cc,dd,(i%2)*.35+t*.5);
    R.push({y:Y(t)-.02,r:q(t)+.012,x:cx(t),c:mixc(col,[0,0,0],.55),g:.9,row:i,lip:1,ao:.45});R.push({y:Y(t)+.03,r:q(t)+.055/Math.max(a,b)*2.2,x:cx(t),c:col,g:.95,row:i,lip:1});
    R.push({y:lerp(Y(t),Y(t1),.5),r:lerp(q(t),q(t1),.5)+.03/Math.max(a,b),x:cx((t+t1)/2),c:col,g:.95,row:i});R.push({y:Y(t1)-.02,r:q(t1),x:cx(t1),c:mixc(col,[0,0,0],.35),g:.95,row:i,ao:.7})}
  const x=curl*h;R.push({y:h,r:.05,x,c:dd,g:.95});R.push({y:h+.12,r:.10/Math.max(a,b)*2,x:x*1.03,c:C.honey,g:.95});R.push({y:h+.3,r:.12/Math.max(a,b)*2,x:x*1.05,c:C.honey,g:.95});R.push({y:h+.5,r:.001,x:x*1.08,c:C.honey,g:.95});
  return loft(R,{segs:56,a,b,n,disp:(t,i,q)=>{if(q.row==null)return 0;const m=k*2,ph=t*m/2+(q.row%2)*Math.PI/2;const s=Math.abs(Math.cos(ph));const wob=noise(Math.cos(t)*1.4+seed,q.y*.7,Math.sin(t)*1.4)*.22*q.r;
    return q.lip?[ .05*s*q.r+wob,-.13*s*Math.min(1,q.r*1.4)]:[.03*s*q.r+wob,0]}})}
function windowAt(kind,s=1){return memo('win'+kind+s,()=>{const L=[];const round=kind==='o';
  if(round){L.push(xf(loft([{y:-.03,r:.42,c:'#30425a',e:.9,g:.99},{y:.0,r:.42,c:'#30425a',e:.9,g:.99},{y:.0,r:.001,c:'#30425a',e:.95,g:.99}],{segs:20}),0,0,0,Math.PI/2));
    L.push(tube(ringPts(.45,16),.085,{close:true,cap:false,c:C.umber,segs:7}));L.push(tube([[-.42,0,.03],[.42,.02,.03]],.03,{c:C.woodD,segs:5}),tube([[0,-.42,.03],[.02,.42,.03]],.03,{c:C.woodD,segs:5}))}
  else{L.push(xf(loft([{y:-.02,r:1,c:'#30425a',e:.9,g:.99},{y:.0,r:1,c:'#30425a',e:.9,g:.99},{y:0,r:.001,e:.95,g:.99}],{segs:20,a:.34,b:.55,n:3.2}),0,0,0,Math.PI/2));
    L.push(tube(ringPts(1,18,(a)=>{const r=sect(a,.37,.58,3.2);return[Math.cos(a)*r,Math.sin(a)*r,0]}),.075,{close:true,cap:false,c:C.umber,segs:7}));
    L.push(tube([[-.33,.05,.03],[.33,.03,.03]],.028,{c:C.woodD,segs:5}),tube([[0,-.55,.03],[0,.55,.03]],.028,{c:C.woodD,segs:5}),xf(slab(.95,.1,.3,{c:C.terra}),0,-.66,.08));
    for(const s of[-1,1])L.push(xf(slab(.34,1.12,.06,{c:C.wood,p:2,n:5}),s*.62,0,.10,0,s*-.45))}
  return merge(L.map(g=>s===1?g:xf(g,0,0,0,0,0,0,s)))})}
function doorAt(c){return memo('door'+c,()=>{const L=[];const arch=(w,h)=>{const p=[];for(let i=0;i<=16;i++){const t=i/16;p.push(t<.3?[-w,h*.62*t/.3,0]:t>.7?[w,h*.62*(1-t)/.3,0]:[-w*Math.cos((t-.3)/.4*Math.PI),h*.62+Math.sin((t-.3)/.4*Math.PI)*h*.38,0])}return p};
  L.push(tube(arch(.62,2.0),.14,{c:C.umber,segs:7}));for(let i=0;i<5;i++){const x=-.46+i*.23,h=[1.55,1.8,1.88,1.8,1.55][i];L.push(xf(slab(.215,h,.08,{c:mixc(hex(c),hex(C.woodD),(i%3)*.25),p:2,n:6}),x,h/2,.0))}
  L.push(tube([[-.5,.5,.06],[.5,.52,.06]],.045,{c:C.soot,segs:5}),tube([[-.5,1.35,.06],[.5,1.33,.06]],.045,{c:C.soot,segs:5}),xf(loft([{y:0,r:.001,c:C.honey,g:.9},{y:.03,r:.07},{y:.1,r:.05},{y:.12,r:.001}],{segs:8}),.32,.95,.03,Math.PI/2));
  L.push(xf(slab(1.6,.22,.6,{c:C.grey}),0,.03,.18));return merge(L)})}
const ROOFS=[[C.cobalt,'#16307a'],[C.teal,C.jade],[C.tenmoku,C.copper],[C.plum,'#372044'],[C.celadon,C.teal],['#7a3322',C.terra]];
export function house(seed,o={}){return memo('house'+seed+JSON.stringify(o),()=>{const r=rng(seed*13+5),L=[];const round=o.round??r()<.35;const n=round?2.1:4.4,a=o.a||lerp(1.9,2.9,r()),b=o.b||(round?a:lerp(1.8,2.7,r())),h=o.h||lerp(3.2,7.6,r()*r())+(r()<.25?1.6:0);
  const wall=hex([C.cream,C.buff,'#c2b6a6',C.ochre,'#b98a72','#a9a8a6'][Math.floor(r()*6)]),[c,c2]=o.roof||ROOFS[Math.floor(r()*ROOFS.length)],gl=hex(c),bel=lerp(-.02,.13,r()),lx=(r()-.5)*.5,lz=(r()-.5)*.35;
  const pts=[{y:-3,r:1.06,c:C.umber,ao:.6},{y:0,r:1.05,c:mixc(wall,hex(C.umber),.6),ao:.8},{y:.5,r:1.0+bel*.6,c:wall},{y:h*.4,r:1+bel,c:wall,x:lx*.2,z:lz*.2},{y:h*.72,r:.97+bel*.4,c:wall,x:lx*.5,z:lz*.5,g:.12},{y:h*.86,r:.93,c:mixc(wall,gl,.7),g:.5,x:lx*.8,z:lz*.8},{y:h,r:.92,c:gl,g:.92,x:lx,z:lz}];
  L.push(vessel(pts,{segs:44,steps:4,a,b,n,disp:(t,i,q)=>noise(Math.cos(t)*1.6+seed*3.1,q.y*.45,Math.sin(t)*1.6)*.26}));
  L.push(xf(hat({a:a*1.02,b:b*1.02,n:round?2:3.4,h:lerp(1.8,3.6,r())*(o.tall||1),c,c2,seed,curl:(r()-.5)*.32,k:round?10:12,rows:8+Math.floor(r()*3)}),lx,h,lz));
  // openings on four faces
  // the true wall under a window: same profile and same bumps as the body
  const ringsAt=profile(pts,4),wallAt=(T,y)=>{let i=1;while(i<ringsAt.length-1&&ringsAt[i].y<y)i++;const p=ringsAt[i-1],q=ringsAt[i],u=clamp((y-p.y)/(q.y-p.y||1)),R=sect(T,a,b,n)*lerp(p.r,q.r,u)+noise(Math.cos(T)*1.6+seed*3.1,y*.45,Math.sin(T)*1.6)*.26;return[Math.cos(T)*R+lerp(p.x,q.x,u),Math.sin(T)*R+lerp(p.z,q.z,u)]};
  const face=(f,t,y)=>{const A=f*Math.PI/2,T=A+Math.atan2(t,f%2?b:a),L0=wallAt(T-.16,y),L1=wallAt(T+.16,y),m=wallAt(T,y);const nx=L1[1]-L0[1],nz=-(L1[0]-L0[0]),l=Math.hypot(nx,nz)||1;const up=wallAt(T,y+.5),lo=wallAt(T,Math.max(.1,y-.5)),sx=nx/l,sz=nz/l;const push=Math.max(0,((up[0]-m[0])*sx+(up[1]-m[1])*sz+(lo[0]-m[0])*sx+(lo[1]-m[1])*sz)*.5)+.05;return[m[0]+sx*push,y,m[1]+sz*push,0,Math.atan2(sx,sz)]};
  // coils pressed round the wall
  const coil=(y,cc,rad)=>L.push(tube([...Array(36).keys()].map(i=>{const t=i/36*Math.PI*2,yy=y+noise(Math.cos(t)*2,seed,Math.sin(t)*2)*.12,w=wallAt(t,yy);return[w[0],yy,w[1]]}),rad,{close:true,cap:false,c:cc,segs:6,g:.03}));
  coil(h*.97,C.woodD,.14);if(r()<.7)coil(h*.5,C.umber,.11);
  const door=o.door??Math.floor(r()*4);{const p=face(door,0,0);L.push(xf(doorAt([C.wood,C.teal,C.copper,C.cobalt][Math.floor(r()*4)]),...p))}
  for(let f=0;f<4;f++){const hi=h>4.3;if(f!==door&&r()<.85){const p=face(f,(r()-.5)*1.0,1.6);L.push(xf(windowAt(r()<.4?'o':'a'),...p))}if(hi){const m=r()<.5?[0]:[-.75,.75];for(const t of m)if(r()<.85)L.push(xf(windowAt(r()<.35?'o':'a',.86),...face(f,t,h*.68)))}}
  // chimney: stacked pots
  const ca=r()*6.28,cx=Math.cos(ca)*a*.45+lx,cz=Math.sin(ca)*b*.45+lz,ch=h+.9;L.push(xf(vessel([{y:-.8,r:.3,c:C.terra,p:1},{y:.7,r:.28},{y:.75,r:.38},{y:.9,r:.38},{y:1.0,r:.26,g:.5,c},{y:1.5,r:.34,g:.9},{y:1.85,r:.2,g:.9},{y:1.8,r:.12,c:C.soot},{y:1.4,r:.001,c:C.soot}],{segs:14,steps:3}),cx,ch,cz,(r()-.5)*.2,0,(r()-.5)*.2));
  return{g:merge(L),a:a*(1+Math.max(0,bel)),b:b*(1+Math.max(0,bel)),h,round}})}

/* ---- kilns ---- */
function hoops(L,ys,rf,c=C.soot){for(const y of ys)L.push(tube([...Array(28).keys()].map(i=>{const t=i/28*6.283;return[Math.cos(t)*rf(y),y+noise(i*.3,y)*.06,Math.sin(t)*rf(y)]}),.09,{close:true,cap:false,c,segs:6}))}
export function mouth(w=1.1,h=1.7){return memo('mouth'+w+h,()=>{const L=[];const pts=[];for(let i=0;i<=14;i++){const t=i/14*Math.PI;pts.push([-Math.cos(t)*w,Math.sin(t)*h,0])}
  L.push(xf(loft([{y:0,r:1,c:'#120c0a',e:1,g:.0},{y:.01,r:.001,c:'#120c0a',e:1}],{segs:24,a:w,b:h,n:2.1}),0,0,.36,Math.PI/2));
  for(let i=0;i<11;i++){const t=(i+.5)/11*Math.PI;L.push(xf(slab(.42,.36,1.2,{c:i%2?C.terra:C.umber,n:5,bev:.07}),-Math.cos(t)*(w+.2),Math.sin(t)*(h+.2),.12,0,0,-t+Math.PI/2))}
  L.push(xf(slab(w*2.6,.3,1.0,{c:C.umber}),0,-.05,.3));return merge(L)})}
export function bottleKiln(){return memo('bk',()=>{const L=[];const P=[{y:-2,r:4.3,c:C.umber},{y:0,r:4.25,c:C.terra,p:1},{y:2.5,r:4.35,c:'#9c4c2c'},{y:5,r:3.7},{y:8,r:2.3,c:'#7d3c28'},{y:11,r:1.45},{y:14,r:1.15,c:C.umber},{y:14.4,r:1.45,sharp:1},{y:15,r:1.5,c:C.cobalt,g:.9},{y:15.6,r:1.2,g:.95},{y:15.3,r:.9,c:C.soot},{y:13,r:.001,c:C.soot}];
  L.push(vessel(P,{segs:56,steps:5,disp:(t,i,q)=>noise(Math.cos(t)*2,q.y*.4,Math.sin(t)*2)*.3+(q.y<13?.05*Math.sign(Math.sin(t*24+Math.floor(q.y*2)*1.57)):0)}));
  const rf=y=>{let a=P[0],b=P[1];for(let i=1;i<P.length;i++)if(P[i].y>=y){a=P[i-1];b=P[i];break}return lerp(a.r,b.r,(y-a.y)/(b.y-a.y||1))+.08};hoops(L,[1.0,3.1,5.1,7,9,11.2,13],rf);
  for(let k=0;k<5;k++){const t=Math.PI/2+k*Math.PI*2/5,m=k===0;L.push(xf(mouth(m?1.25:.7,m?2.0:1.1),Math.cos(t)*4.28,m?.1:.1,Math.sin(t)*4.28,0,Math.atan2(Math.cos(t),Math.sin(t))))}
  for(let k=0;k<7;k++){const t=k*.9+.4;L.push(xf(windowAt('o',.6),Math.cos(t)*rf(6.6)*1.0,6.6,Math.sin(t)*rf(6.6)*1.0,-.5,Math.atan2(Math.cos(t),Math.sin(t))))}
  return merge(L)})}
export function domeKiln(){return memo('dk',()=>{const L=[];const P=[{y:-2,r:4.8,c:C.umber},{y:0,r:4.7,c:C.shino,p:1},{y:2,r:4.8,c:C.shino},{y:4,r:4.1,g:.3,c:C.celadon},{y:5.6,r:2.7,g:.7,c:C.jade},{y:6.4,r:1.3,g:.95,c:C.teal},{y:6.9,r:1.5},{y:7.4,r:.8,g:.95},{y:7.7,r:.001,g:.95}];
  L.push(vessel(P,{segs:56,steps:5,disp:(t,i,q)=>noise(Math.cos(t)*2+4,q.y*.4,Math.sin(t)*2)*.35+.12*Math.cos(t*10)*clamp(1-q.y/6)}));
  for(let k=0;k<6;k++){const t=k*Math.PI/3+.52,x=Math.cos(t),z=Math.sin(t),hh=8+((k*7)%5);const pp=[];for(let i=0;i<=8;i++){const u=i/8;pp.push([x*(4.2+1.3*Math.sin(u*2.6)),3+u*(hh-3),z*(4.2+1.3*Math.sin(u*2.6))])}
    L.push(tube(pp,u=>.36+.06*Math.sin(u*20)+(u>.95?.12:0),{c:k%2?C.teal:C.copper,g:.9,segs:10}),tube([[x*3,3.8,z*3],[x*4.3,3.3,z*4.3]],.45,{c:C.umber,segs:10}))}
  for(let k=0;k<4;k++){const t=Math.PI/2+k*Math.PI/2,m=k===0;L.push(xf(mouth(m?1.25:.6,m?2.0:.9),Math.cos(t)*4.78,.1,Math.sin(t)*4.78,0,Math.atan2(Math.cos(t),Math.sin(t))))}
  return merge(L)})}
export function dragonKiln(){return memo('gk',()=>{const L=[];// a climbing kiln: chambers up the slope like a sleeping beast
  for(let i=0;i<6;i++){const s=1.25-.09*i,y=i*1.15,z=-i*3.0;const P=[{y:-3,r:1.05,c:C.umber},{y:0,r:1.03,c:i%2?C.terra:'#8c3d24',p:1},{y:1.6*s,r:1},{y:2.6*s,r:.8,c:'#6e3222'},{y:3.2*s,r:.42,g:.45,c:C.tenmoku},{y:3.42*s,r:.001,g:.9}];
    L.push(xf(vessel(P,{segs:36,steps:4,a:3.0*s,b:1.95*s,n:2.6,disp:(t,k,q)=>noise(Math.cos(t)*2+i*5,q.y*.6,Math.sin(t)*2)*.3}),0,y,z));
    for(const sd of[-1,1]){L.push(xf(mouth(.5,.8),sd*3.0*s,y+.2,z,0,sd*Math.PI/2));L.push(xf(vessel([{y:-.5,r:.4,c:C.umber},{y:.8,r:.3},{y:1.2,r:.42,c:C.copper,g:.9},{y:1.5,r:.2,g:.9},{y:1.2,r:.001,c:C.soot}],{segs:12,steps:3}),sd*1.5*s,y+2.9*s,z,0,0,sd*-.25))}}
  L.push(xf(mouth(1.25,2.0),0,.1,2.44));L.push(xf(vessel([{y:-2,r:1.3,c:C.umber},{y:3,r:.9,c:C.terra,p:1},{y:7,r:.65},{y:7.4,r:.95,c:C.copper,g:.9},{y:8,r:.8,g:.9},{y:7.6,r:.4,c:C.soot},{y:6,r:.001,c:C.soot}],{segs:18,steps:4}),0,6.4,-18));
  return merge(L)})}

/* ---- small street things ---- */
export function lampPost(seed=1){return memo('lp'+seed,()=>{const s=seed%2?1:-1;const L=[tube([[0,-4.5,0],[0,.4,0],[.05*s,1.6,.03],[0,2.7,0],[.22*s,3.25,0],[.62*s,3.35,0],[.8*s,3.15,0]],t=>.13-.07*t+.03*Math.sin(t*24),{c:C.umber,segs:8,g:.05}),vessel([{y:-.3,r:.45,c:C.grey},{y:.15,r:.4},{y:.3,r:.2},{y:.45,r:.16}],{segs:14,steps:3})];
  L.push(xf(lantern(),.8*s,2.42,0));return{g:merge(L),lx:.8*s,ly:2.66}})}
export function lantern(lit=false){const e=lit?1.8:.95;return memo('ln'+lit,()=>merge([vessel([{y:0,r:.001,c:C.umber},{y:0,r:.17},{y:.07,r:.19}],{segs:12,steps:2}),loft([{y:.07,r:.15,c:lit?'#ff8a35':'#7a6a58',g:.9,e},{y:.25,r:.19,c:lit?'#ffa04a':'#8a7a64',e},{y:.42,r:.14,c:lit?'#ff8a35':'#7a6a58',e}],{segs:12}),
  vessel([{y:.40,r:.21,c:C.tenmoku,g:.9},{y:.47,r:.23},{y:.6,r:.1},{y:.7,r:.05},{y:.74,r:.001}],{segs:12,steps:2}),...[0,1,2,3].map(i=>{const a=i*Math.PI/2+.4;return tube([[Math.cos(a)*.17,.05,Math.sin(a)*.17],[Math.cos(a)*.215,.25,Math.sin(a)*.215],[Math.cos(a)*.17,.44,Math.sin(a)*.17]],.018,{c:C.soot,segs:5})})]))}
export function shrineLamp(){return memo('sh',()=>merge([vessel([{y:-1.2,r:.8,c:C.umber},{y:0,r:.75,c:C.grey},{y:.18,r:.7},{y:.25,r:.45},{y:.7,r:.32,c:C.buff,p:1},{y:1.05,r:.3},{y:1.15,r:.5,c:C.cobalt,g:.7},{y:1.35,r:.72,g:.95},{y:1.42,r:.7,g:.95},{y:1.3,r:.5,c:C.soot},{y:1.22,r:.001,c:C.soot}],{segs:24,steps:4,disp:(t,i,q)=>q.y>1.1?.05*Math.cos(t*6):0}),...[0,1,2].map(i=>xf(pot('cup',i+3),Math.cos(i*2.1+.4)*.85,0,Math.sin(i*2.1+.4)*.85))]))}
export function boardwalk(len,w=2,seed=1){return memo('bw'+len.toFixed(1)+w+seed,()=>{const r=rng(seed+3),L=[];const n=Math.round(len/.42);for(let i=0;i<n;i++){const z=-len/2+(i+.5)*len/n;L.push(xf(slab(w+(r()-.5)*.35,.12,len/n*.88,{c:mixc(hex(C.wood),hex('#8a745e'),r()),p:2,n:6,segs:12}),(r()-.5)*.1,-.06+(r()-.5)*.04,z,(r()-.5)*.03,(r()-.5)*.08,(r()-.5)*.03))}
  for(let z=-len/2+.3;z<len/2;z+=2.2)for(const s of[-1,1]){const t=.25+r()*.5;L.push(tube([[s*(w/2-.02),-4,z],[s*(w/2+.03),-1,z+.05],[s*(w/2+.02),t,z]],.11,{c:C.woodD,segs:7}))}
  for(const s of[-1,1])L.push(tube([[s*w*.42,-.2,-len/2],[s*w*.42,-.24,0],[s*w*.42,-.2,len/2]],.09,{c:C.woodD,segs:6}));return merge(L)})}
export function boat(seed=1){return memo('boat'+seed,()=>{const col=[C.teal,C.copper,C.cobalt][seed%3];const L=[loft([{y:-.05,r:.001,c:C.woodD},{y:-.05,r:.55},{y:.15,r:.82,c:C.wood,p:2},{y:.42,r:.98,c:col,g:.6},{y:.52,r:1.03,c:col,g:.9},{y:.54,r:.95,g:.9},{y:.35,r:.88,c:C.woodD,ao:.6},{y:.1,r:.6,ao:.4},{y:.1,r:.001,ao:.4}],{segs:28,a:.75,b:1.9,n:1.75,disp:(t,i,q)=>[0,q.y>.1?.38*Math.pow(Math.abs(Math.sin(t)),6):0]})];
  for(const z of[-.7,.5])L.push(xf(slab(1.3,.07,.3,{c:C.wood,p:2}),0,.36,z));return merge(L)})}
export function shelf(seed=1){return memo('shelf'+seed,()=>{const r=rng(seed+40),L=[];for(const x of[-1.1,1.1])for(const z of[-.25,.25])L.push(tube([[x,-.5,z],[x+(r()-.5)*.06,1.1,z],[x,2.1,z]],.055,{c:C.woodD,segs:6}));
  for(const y of[.35,1.0,1.65]){L.push(xf(slab(2.5,.08,.65,{c:C.wood,p:2}),0,y,0,0,0,(r()-.5)*.04));let x=-1;while(x<1){const k=['cup','bowl','bottle','cup','jar'][Math.floor(r()*5)],s=k==='jar'||k==='bottle'?.4:.6+r()*.3;if(r()<.78)L.push(xf(pot(k,1+Math.floor(r()*6)),x,y+.04,(r()-.5)*.2,0,r()*6,0,s));x+=.42}}return merge(L)})}
export function reeds(seed=1){return memo('reed'+seed,()=>{const r=rng(seed+90),L=[];for(let i=0;i<11;i++){const a=r()*6.28,d=r()*.45,h=.7+r()*1.1,l=.25+r()*.45,x=Math.cos(a)*d,z=Math.sin(a)*d;L.push(tube([[x,-1,z],[x,h*.4,z],[x+Math.cos(a)*l*.4,h*.8,z+Math.sin(a)*l*.4],[x+Math.cos(a)*l,h,z+Math.sin(a)*l]],t=>.045*(1-t)+.006,{c:mixc(hex(C.moss),hex(C.jade),r()),g:.6,segs:4,flat:.35,cap:false}));
   if(r()<.3)L.push(tube([[x,h*.4,z],[x,h*1.1,z],[x+.02,h*1.3,z]],t=>t>.5?.055:.015,{c:C.umber,segs:6}))}return merge(L)})}
export function lily(){return memo('lily',()=>{const L=[];const r=rng(8);for(let i=0;i<6;i++){const a=i*1.1,d=.35+r()*.7,s=.25+r()*.25;L.push(xf(loft([{y:0,r:.98,c:C.moss,g:.9},{y:.02,r:1,c:C.jade,g:.95},{y:.012,r:.6,c:C.moss,g:.95},{y:.0,r:.001,g:.95}],{segs:16,disp:(t)=>-.7*Math.exp(-t*t*30)}),Math.cos(a)*d,.02,Math.sin(a)*d,0,a*3,0,s))}
  for(let k=0;k<7;k++)L.push(xf(sculptPetal(),.1,.05,0,0,k*.9,0,.5));return merge(L)})}
const sculptPetal=()=>memo('petal',()=>loft([{y:0,r:.03,c:C.shino,g:.9},{y:.12,r:.12,z:.08,c:'#e8b7b0'},{y:.26,r:.09,z:.16,c:'#f0d0c8'},{y:.36,r:.001,z:.18}],{segs:8,b:.3}));
export function rock(seed=1,c=C.grey){return memo('rock'+seed+c,()=>loft([{y:-1,r:1,c,ao:.6},{y:0,r:1},{y:.4,r:.9},{y:.75,r:.62},{y:.95,r:.3},{y:1,r:.001}],{segs:18,n:2.6,disp:(t,i,q)=>noise(Math.cos(t)*1.3+seed*5,q.y*1.8,Math.sin(t)*1.3)*.6*q.r}))}
export function gate(w=3.6,h=3.4){return memo('gate'+w+h,()=>{const L=[];for(let i=0;i<7;i++){const x=-w/2+(i+.5)*w/7;L.push(tube([[x,-.6,0],[x+.04,h*.5,0],[x,h*(1-.0*i),0]],t=>.13+.03*Math.sin(t*30+i),{c:i%2?C.umber:C.terra,segs:8,p:1}));L.push(xf(loft([{y:0,r:.15,c:C.cobalt,g:.9},{y:.15,r:.18,g:.9},{y:.45,r:.001,g:.9}],{segs:8}),x,h,0))}
  for(const y of[.7,h*.72])L.push(tube([[-w/2-.1,y,.12],[0,y+.06,.14],[w/2+.1,y,.12]],.1,{c:C.soot,segs:7}));return merge(L)})}
export function gatePosts(w=3.6,h=4.2){return memo('gp'+w+h,()=>merge([-1,1].map(s=>xf(vessel([{y:-2,r:.62,c:C.umber},{y:.3,r:.6,c:C.buff,p:1},{y:h*.5,r:.5},{y:h*.8,r:.52,g:.5,c:C.teal},{y:h,r:.75,g:.95},{y:h+.3,r:.5,g:.95},{y:h+.8,r:.55,c:C.honey,g:.95},{y:h+1.2,r:.001,g:.95}],{segs:18,steps:4}),s*(w/2+.55),0,0))))}
export function cable(a,b,sag,items,seed=1){// rope with hanging cups, bells and little lights
  const r=rng(seed+17),L=[],p=[],lights=[];const n=14;for(let i=0;i<=n;i++){const t=i/n;p.push([lerp(a[0],b[0],t),lerp(a[1],b[1],t)-sag*4*t*(1-t),lerp(a[2],b[2],t)])}L.push(tube(p,.022,{c:C.soot,segs:4,cap:false}));
  for(let i=1;i<n;i++){const q=p[i],k=items[i%items.length];if(k==='l'){L.push(xf(lantern(),q[0],q[1]-.78,q[2],0,i,0,.95));lights.push([q[0],q[1]-.55,q[2]])}else if(k)L.push(tube([[q[0],q[1],q[2]],[q[0],q[1]-.22,q[2]]],.01,{c:C.soot,segs:3,cap:false}),xf(pot(k,1+(i%6)),q[0],q[1]-.2,q[2],Math.PI,i,0,.62))}
  return{g:merge(L),lights}}
export function vat(c=C.teal){return memo('vat'+c,()=>merge([vessel([{y:-3,r:2.1,c:C.umber},{y:0,r:2.0,c:C.grey,p:1},{y:1.2,r:2.25,c:C.buff},{y:2.0,r:2.2,c,g:.6},{y:2.25,r:2.4,g:.95},{y:2.4,r:2.35,g:.95},{y:2.2,r:2.0,g:.95},{y:2.0,r:1.95}],{segs:36,steps:3,disp:(t,i,q)=>q.y>1.1&&q.y<2.1?.1*Math.max(0,noise(Math.cos(t)*3,0,Math.sin(t)*3)):0}),loft([{y:1.98,r:1.98,c,e:1.28,g:.99},{y:2.02,r:1.0,c,e:1.34,g:.99},{y:2.0,r:.001,c,e:1.3,g:.99}],{segs:28}),tube(ringPts(2.18,28,(a,r)=>[Math.cos(a)*r,.6,Math.sin(a)*r]),.1,{close:true,cap:false,c:C.soot,segs:6})]))}
export function drip(seed=1,c=C.celadon){return memo('drip'+seed+c,()=>{const r=rng(seed+70),L=[];const h=3+r()*4;const cap=1.1+r()*1.1;// glaze that ran over and set hard: a shape between mushroom and candle
  const R=[{y:-2,r:.7,c:C.umber},{y:0,r:.62,c:C.buff,p:1},{y:h*.4,r:.34+r()*.12,x:(r()-.5)*.5},{y:h*.8,r:.36,g:.3,c},{y:h*.86,r:cap*.86,c,g:.95},{y:h*.93,r:cap,g:.95},{y:h*1.03,r:cap*.72,g:.95},{y:h*1.1,r:.001,g:.95}];
  L.push(vessel(R,{segs:32,steps:4,disp:(t,i,q)=>{const e=Math.exp(-Math.pow((q.y-h*.885)/(h*.055),2));return[0,-e*(.75*Math.max(0,noise(Math.cos(t)*2.4+seed,seed,Math.sin(t)*2.4))*2.2)]}}));return merge(L)})}
export function rack(seed=1){return memo('rack'+seed,()=>{const r=rng(seed+140),L=[];for(const x of[-1.6,1.6])L.push(tube([[x,-1,0],[x,1.6,.05],[x*.98,3.3,0]],.09,{c:C.woodD,segs:7}));for(const y of[1.5,2.4,3.2]){L.push(tube([[-1.8,y,0],[0,y-.05,0],[1.8,y,0]],.05,{c:C.wood,segs:6}));for(let x=-1.35;x<1.4;x+=.62)if(r()<.8){const c=[C.cobalt,C.celadon,C.shino,C.copper,C.honey][Math.floor(r()*5)];L.push(xf(loft([{y:-.04,r:.001,c:C.buff},{y:-.04,r:.14},{y:.0,r:.27,c,g:.9},{y:.02,r:.28,g:.9},{y:0,r:.18,g:.95},{y:-.01,r:.001,g:.95}],{segs:16}),x,y-.32,.02,Math.PI/2+(r()-.5)*.3,0,0))}}return merge(L)})}
export function plaster(seed=1){return memo('pl'+seed,()=>loft([{y:-1,r:1,c:C.umber},{y:.1,r:1,c:C.shino},{y:.8,r:.96},{y:1,r:.88},{y:1.0,r:.001}],{segs:20,n:5,a:.8,b:.6,disp:(t,i)=>noise(Math.cos(t)+seed,i,Math.sin(t))*.12}))}
/* unfinished giants of the clay pits */
export function giantHead(){return memo('gh',()=>sculpt([{t:'e',a:[0,3.4,0],rad:[2.7,3.5,2.8],col:'#a4553a',k:.5},{t:'e',a:[0,1.0,.5],rad:[2.2,1.6,2.2],col:'#8f4632',k:.8},{t:'e',a:[0,3.3,2.7],rad:[.55,1.3,.65],col:'#a4553a',k:.45},{t:'c',a:[-1.9,4.4,2.05],bb:[1.9,4.4,2.05],r:.42,col:'#9a4d35',k:.5},{t:'e',a:[-1.05,3.75,2.5],rad:[.7,.42,.5],sub:1,k:.3,col:'#4c2018'},{t:'e',a:[1.05,3.75,2.5],rad:[.7,.42,.5],sub:1,k:.3,col:'#4c2018'},{t:'e',a:[-1.05,3.66,2.2],rad:[.62,.3,.4],col:'#8f4632',k:.15},{t:'e',a:[1.05,3.66,2.2],rad:[.62,.3,.4],col:'#8f4632',k:.15},
  {t:'c',a:[-.7,1.75,2.55],bb:[.7,1.75,2.55],r:.2,col:'#8f4632',k:.3},{t:'c',a:[-.6,1.4,2.5],bb:[.6,1.4,2.5],r:.24,col:'#8f4632',k:.3},{t:'o',a:[0,6.4,0],R:1.5,r:.4,col:'#7c3a28',k:.4},{t:'s',a:[2.6,5.8,.6],r:1.5,sub:1,k:.6,col:'#6b3022'}],{cell:.17,bump:.12,bf:1.1}))}
export function giantHand(){return memo('ghd',()=>{const p=[{t:'b',a:[0,1.6,0],half:[1.5,1.7,.6],r:.55,col:'#a4553a',k:.5},{t:'c',a:[0,-2,0],bb:[0,.3,0],r:1.0,r2:1.05,col:'#8f4632',k:.6}];const F=[[-1.15,2.9,-1.5,5.0],[-.4,3.1,-.5,5.8],[.4,3.1,.5,5.6],[1.1,2.9,1.45,4.8]];for(const[a,b,c,d]of F)p.push({t:'c',a:[a,b,0],bb:[(a+c)/2,(b+d)/2,.25],r:.44,r2:.4,col:'#a4553a',k:.3},{t:'c',a:[(a+c)/2,(b+d)/2,.25],bb:[c,d,1.0],r:.4,r2:.34,col:'#9a4d35',k:.2});p.push({t:'c',a:[1.2,1.2,.2],bb:[2.5,2.6,.9],r:.5,r2:.4,col:'#a4553a',k:.4});return sculpt(p,{cell:.13,bump:.08,bf:1.4})})}
export function valveWheel(){return memo('vw',()=>merge([tube(ringPts(.62,20),.085,{close:true,cap:false,c:C.copper,g:.9,segs:8}),...[0,1,2,3].map(i=>{const a=i*Math.PI/2;return tube([[0,0,0],[Math.cos(a)*.6,Math.sin(a)*.6,0]],.05,{c:C.umber,segs:6})}),xf(loft([{y:0,r:.001,c:C.honey,g:.9},{y:0,r:.17},{y:.15,r:.13},{y:.2,r:.001}],{segs:12}),0,0,-.05,Math.PI/2)]))}
export function valveBase(){return memo('vb',()=>merge([vessel([{y:-1,r:.6,c:C.umber},{y:.1,r:.55,c:C.grey},{y:.3,r:.3,c:C.teal,g:.8},{y:1.1,r:.26},{y:1.35,r:.38},{y:1.7,r:.3},{y:1.85,r:.001}],{segs:18,steps:3}),tube([[0,1.4,.2],[0,1.4,.55]],.1,{c:C.soot,segs:8}),tube([[.2,.9,-.1],[.9,.7,-.4],[1.3,-.6,-.6]],.2,{c:C.copper,g:.8,segs:9}),tube([[-.2,.9,-.1],[-.9,.6,-.3],[-1.2,-.6,-.5]],.17,{c:C.teal,g:.8,segs:9})]))}
export function shopRoof(){return memo('sroof',()=>merge([hat({a:4.3,b:3.7,n:4,h:2.5,rows:9,c:C.cobalt,c2:C.teal,k:14,seed:3,curl:.12,p:1.1}),xf(slab(7.2,.2,.24,{c:C.woodD,p:2}),0,-.1,-2.7),xf(slab(7.2,.2,.24,{c:C.woodD,p:2}),0,-.1,2.7),xf(slab(.2,.2,5.6,{c:C.woodD,p:2}),0,-.12,0),tube([[0,-.1,.1],[0,-.25,.1]],.02,{c:C.soot,segs:4})]))}
export function wheel(){return memo('wheel',()=>merge([vessel([{y:-.4,r:.62,c:C.umber},{y:.08,r:.6,c:C.grey},{y:.16,r:.52},{y:.2,r:.14,c:C.woodD},{y:.55,r:.12},{y:.6,r:.42,c:C.wood,p:.8},{y:.68,r:.44},{y:.7,r:.4},{y:.7,r:.001}],{segs:28,steps:3})]))}
export function stool(){return memo('stool',()=>merge([vessel([{y:-.3,r:.2,c:C.woodD},{y:.42,r:.24},{y:.46,r:.36,c:C.wood,p:2},{y:.54,r:.37},{y:.56,r:.3},{y:.55,r:.001}],{segs:16,steps:3})]))}
export {sculpt,merge,xf,loft,vessel,tube,slab,hex,mixc,rng};
