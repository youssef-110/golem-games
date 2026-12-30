// One kind of foe per place: Shardlings (broken pots), Drips (living glaze), Moulds (plaster that wants to close on you).
import * as THREE from 'three';
import {sculpt,loft,tube,merge,xf,vessel} from './shape.js';
import {makeRig} from './rig.js';
import {clay,U} from './clay.js';
import {damp,clamp,angDiff,lerp,smooth,noise} from './noise.js';
const cache={};const memo=(k,f)=>cache[k]||(cache[k]=f());
const glowM=memo('gm',()=>({}));const eyeMat=c=>memo('eye'+c,()=>new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(2)}));
const sph=memo('sph',()=>new THREE.SphereGeometry(1,16,12));
class Foe{
  constructor(G,x,z,o){this.G=G;this.g=new THREE.Group();this.x=x;this.z=z;this.y=G.level.ground(x,z,50,60);this.vx=this.vz=0;this.yaw=Math.atan2(G.player.p.x-x,G.player.p.z-z);this.s=o.s||1;this.st='rise';this.t=0;this.fl=0;this.gl=0;this.dead=false;this.ghost=true;this.cd=.5+Math.random()*1.2;this.side=Math.random()<.5?-1:1;this.seed=Math.random()*99;this.stag=0;G.scene.add(this.g);this.tall=1.7*this.s;this.fresh=1;
    if(o.water)G.fx.splash(x,z,20,1.2);G.fx.dust(x,this.y+.1,z,10,[.2,.25,.3],1.8,.6);G.sfx('rise',this)}
  get cy(){return this.y+.55*this.s}
  hurt(d,dx,dz,kb,kind){if(this.dead||this.st==='rise')return false;d=this.modify?this.modify(d,dx,dz,kind):d;if(d<=0)return true;const G=this.G;this.hp-=d;this.fl=1;const q=kb/this.mass;this.vx=dx*q;this.vz=dz*q;const y=this.cy;
    G.fx.spark(this.x-dx*this.r*.6,y,this.z-dz*this.r*.6,kind==='heavy'?14:7,[2.4,1.7,1],kind==='heavy'?7:5);G.fx.flash(this.x-dx*this.r*.6,y,this.z-dz*this.r*.6,kind==='heavy'?1.7:1.1,[1.1,.7,.35]);G.fx.shards(this.x,y,this.z,kind==='heavy'?7:3,this.col,3.4,.9);G.sfx(kind==='heavy'||kind==='fire'?'hitH':'hit',this);
    if(this.hp<=0){this.die(dx,dz);return true}
    if(!this.armor||kind==='heavy'||kind==='fire'){if(!(this.big&&this.st==='go'&&kind!=='heavy')){this.st='stun';this.t=0;this.stunL=kind==='heavy'?.55:.3;this.free()}}return true}
  free(){if(this.tok){this.tok=false;this.G.tokens--}}
  take(){if(this.G.tokens>=(this.G.place===1?1:2))return false;this.tok=true;this.G.tokens++;return true}
  die(dx,dz){const G=this.G;this.dead=true;this.free();G.sfx('shatter',this);G.fx.shards(this.x,this.cy,this.z,this.big?34:18,this.col,this.big?6:4.6,this.big?1.9:1.3);G.fx.dust(this.x,this.cy,this.z,10,this.col.map(v=>v*.5+.12),2.4,.7);G.fx.flash(this.x,this.cy,this.z,1.8,[.34,.32,.34],.10);G.fx.ember(this.x,this.cy,this.z,8,2,.1);G.onKill(this);this.remove()}
  remove(){this.free();this.G.scene.remove(this.g);for(const m of this.mats||[])m.dispose()}
  dp(){const p=this.G.player.p;this.dx=p.x-this.x;this.dz=p.z-this.z;this.d=Math.hypot(this.dx,this.dz)||1e-3;this.py=p.y;this.to=Math.atan2(this.dx,this.dz)}
  face(k,dt){this.yaw+=angDiff(this.yaw,this.to)*(1-Math.exp(-k*dt))}
  steer(tx,tz,k,dt){this.vx=damp(this.vx,tx,k,dt);this.vz=damp(this.vz,tz,k,dt)}
  step(dt){const L=this.G.level;for(const e of this.G.enemies)if(e!==this&&!e.dead){const dx=this.x-e.x,dz=this.z-e.z,d=Math.hypot(dx,dz),m=this.r+e.r+.15;if(d<m&&d>1e-3){this.x+=dx/d*(m-d)*.25;this.z+=dz/d*(m-d)*.25}}
    const ox=this.x,oz=this.z,p={x:this.x+this.vx*dt,y:this.y,z:this.z+this.vz*dt};L.push(p,this.r,1);const h=L.ground(p.x,p.z,this.y,.6);if(h>L.water-.25&&h<this.y+.8){this.x=p.x;this.z=p.z}else{const h2=L.ground(p.x,oz,this.y,.6),h3=L.ground(ox,p.z,this.y,.6);if(h2>L.water-.25)this.x=p.x;else if(h3>L.water-.25)this.z=p.z;else{this.vx*=.5;this.vz*=.5}}
    const g=L.ground(this.x,this.z,this.y,.6);this.y=damp(this.y,g,18,dt)}
  hitPlayer(range,arc,d=1){const p=this.G.player;this.dp();if(this.d<range+p.r&&Math.abs(this.py-this.y)<1.2*Math.max(1,this.s*.8)&&(arc<=-1||(this.dx*Math.sin(this.yaw)+this.dz*Math.cos(this.yaw))/this.d>arc))return p.hurt(d,this.x,this.z);return false}
  update(dt){this.t+=dt;this.dp();this.fl=damp(this.fl,0,16,dt);if(this.st==='rise'){const q=smooth(0,.7,this.t);this.g.scale.setScalar(this.s*q);if(this.t>.75){this.st='idle';this.t=0;this.ghost=false}}else this.g.scale.setScalar(this.s);
    if(this.G.player.dead&&this.st!=='rise')this.st='idle';this.think(dt);if(this.dead)return;this.step(dt);for(const m of this.mats){m.userData.u.uFlash.value=this.fl*this.fl*.85;m.userData.u.uGlow.value=this.gl}
    this.g.position.set(this.x,this.y,this.z);this.g.rotation.y=this.yaw;this.anim(dt)}
}
/* ---------------- Shardling ---------------- */
const jarGeo=(v)=>memo('jar'+v,()=>{const c=['#7d5a48','#3f6f86','#8a4a34','#4a5a78'][v],g=['#1f3f9c','#6fae94','#c98a2c','#5c2f55'][v];
  return sculpt([{t:'e',a:[0,.05,0],rad:[.42,.38,.46],col:c,k:.05},{t:'e',a:[0,.12,-.28],rad:[.30,.28,.25],col:g,g:.95,k:.12},{t:'o',a:[0,.12,.38],R:.27,r:.05,axis:'z',col:g,g:.9,k:.05},{t:'e',a:[0,.12,.32],rad:[.27,.25,.34],sub:1,col:'#15100f',k:.04},{t:'b',a:[.22,.42,.35],half:[.16,.16,.2],r:.02,rot:[.4,.5,.6],sub:1,k:.02,col:'#d8b898'},{t:'b',a:[-.34,.26,.2],half:[.10,.2,.08],r:.01,rot:[.2,.9,.4],sub:1,k:.02,col:'#d8b898'},{t:'b',a:[.05,.5,-.1],half:[.05,.12,.16],r:.01,rot:[0,.3,.5],sub:1,k:.02,col:'#d8b898'}],{cell:.026,bump:.012,bf:7})});
const legGeo=(v)=>memo('leg'+v,()=>{const c=['#9a7560','#6fa0ae','#b06a4a','#7c8cb0'][v];return merge([loft([{y:0,r:.001,c},{y:.02,r:.7},{y:.22,r:1.05,c},{y:.44,r:.6},{y:.5,r:.001}],{segs:6,a:.075,b:.035}),xf(loft([{y:0,r:.001,c},{y:-.03,r:.8},{y:-.2,r:.9},{y:-.62,r:.001,c:'#e0c8b0'}],{segs:5,a:.07,b:.03}),0,.48,.02,-1.15*0,0,0)])});
const legUp=v=>memo('lu'+v,()=>{const c=['#9a7560','#6fa0ae','#b06a4a','#7c8cb0'][v];return loft([{y:0,r:.001,c},{y:.02,r:.8},{y:.2,r:1.05},{y:.4,r:.5},{y:.43,r:.001}],{segs:6,a:.08,b:.04})});
const legLo=v=>memo('ll'+v,()=>{const c=['#9a7560','#6fa0ae','#b06a4a','#7c8cb0'][v];return loft([{y:-.66,r:.001,c:'#e8d4bc'},{y:-.2,r:.85,c},{y:-.02,r:.9},{y:.04,r:.001}],{segs:6,a:.07,b:.035})});
export class Shardling extends Foe{
  constructor(G,x,z,o={}){super(G,x,z,o);const v=this.v=o.v??Math.floor(Math.random()*4);this.big=this.s>1.4;this.hp=this.max=this.big?12:3;this.r=.42*this.s;this.mass=this.big?2.6:1;this.armor=this.big;this.col=[[.45,.3,.22],[.2,.4,.5],[.5,.25,.15],[.25,.3,.5]][v];
    const m=this.m=clay({scale:2.6,glow:'#3aa0ff'});this.mats=[m];this.body=new THREE.Group();const b=new THREE.Mesh(jarGeo(v),m);b.castShadow=b.receiveShadow=true;this.body.add(b);this.eye=new THREE.Mesh(sph,eyeMat('#58c8ff'));this.eye.scale.setScalar(.085);this.eye.position.set(0,.1,.2);this.body.add(this.eye);this.g.add(this.body);
    this.legs=[...Array(6)].map((_,i)=>{const s=i<3?1:-1,a=[-.75,0,.75][i%3],h=new THREE.Group(),u=new THREE.Mesh(legUp(v),m),l=new THREE.Mesh(legLo(v),m);h.position.set(s*.28,.38,-a*.3);h.rotation.order='YXZ';h.rotation.y=s*Math.PI/2+a*.8*s;u.castShadow=l.castShadow=true;h.add(u);l.position.y=.4;u.add(l);this.g.add(h);return{h,u,l,i,s}});this.ph=0}
  think(dt){const G=this.G,S=this.st;this.cd-=dt;
    if(S==='idle'){this.gl=damp(this.gl,0,8,dt);this.face(7,dt);const want=this.big?3:2.8;let sp=this.d>want+.8?(this.big?2.9:4.1):this.d<want-.8?-2.4:0;const fx=this.dx/this.d,fz=this.dz/this.d,o=this.side*(this.d<5?1.6:.5);this.steer(fx*sp-fz*o,fz*sp+fx*o,5,dt);if(Math.random()<dt*.4)this.side*=-1;
      if(this.cd<=0&&this.d<(this.big?4.2:3.9)&&!G.player.dead&&Math.abs(this.py-this.y)<1.4&&this.take()){this.st='tell';this.t=0;this.spin=this.big&&Math.random()<.45;G.sfx('tell',this)}}
    else if(S==='tell'){const L=(this.big?.72:.48)+(G.place===1?.12:0);this.face(this.t<L*.7?9:1,dt);this.steer(-this.dx/this.d*.9,-this.dz/this.d*.9,6,dt);this.gl=smooth(0,L,this.t)*1.1;if(this.t>L){this.st='go';this.t=0;this.did=false;const v=this.big?(this.spin?5.5:10.5):11.5;this.vx=Math.sin(this.yaw)*v;this.vz=Math.cos(this.yaw)*v;G.sfx('lunge',this)}}
    else if(S==='go'){const L=this.big?(this.spin?.95:.42):.30;if(this.spin){this.steer(this.dx/this.d*4.5,this.dz/this.d*4.5,3,dt)}if(!this.did&&this.hitPlayer(this.r+(this.spin?.75:.45),this.spin?-2:.1))this.did=true;this.gl=damp(this.gl,.3,6,dt);if(this.t>L){this.st='rest';this.t=0;this.free();if(this.big&&!this.spin){G.sfx('slam',.8,this);G.shake(.2);G.fx.dust(this.x,this.y+.1,this.z,10,undefined,3)}}}
    else if(S==='rest'){this.gl=damp(this.gl,0,8,dt);this.steer(0,0,7,dt);if(this.t>(this.big?.95:.62)){this.st='idle';this.cd=1.0+Math.random()*1.6+Math.min(3,G.falls||0)*.5}}
    else if(S==='stun'){this.gl=0;this.steer(0,0,5,dt);if(this.t>this.stunL){this.st='idle';this.cd=Math.max(this.cd,.35)}}else this.steer(0,0,8,dt)}
  anim(dt){const S=this.st,sp=Math.hypot(this.vx,this.vz)/this.s;this.ph+=sp*dt*4.2+dt*.6;const T=U.uTime.value+this.seed,up=S==='tell'?smooth(0,.35,this.t):0,go=S==='go'?1:0,st=S==='stun'?1:0,re=S==='rest'?1:0;
    this.body.position.y=damp(this.body.position.y,.50+Math.sin(T*3)*.02+up*.16-re*.14-go*.08,16,dt);this.body.rotation.x=damp(this.body.rotation.x,-up*.75+go*.4+re*.25-st*.5,18,dt);this.body.rotation.z=damp(this.body.rotation.z,Math.sin(T*2.1)*.06+st*Math.sin(T*40)*.15,14,dt);if(this.spin&&S==='go')this.body.rotation.y+=dt*24;else this.body.rotation.y=damp(this.body.rotation.y%(Math.PI*2),0,10,dt);
    this.eye.scale.setScalar(.085*(1+up*.5)*(st?.4:1));
    for(const l of this.legs){const p=this.ph+(l.i%2)*Math.PI+(l.s>0?0:.5),s=Math.sin(p),c=Math.max(0,Math.cos(p));const front=l.i%3===2;l.h.rotation.y=l.s*Math.PI/2-l.s*([-.75,0,.75][l.i%3])*.9+s*.35*l.s;l.u.rotation.x=lerp(1.0-c*.4,front?.15:1.2,up);l.l.rotation.x=lerp(-1.05-c*.15,front?-.3:-1.2,up)+go*.3}}
}
/* ---------------- Drip: a hood of living glaze that lobs gobs and sinks away ---------------- */
const dripBones=[['base',-1,0,.1,0],['body',0,0,.6,0],['head',1,0,1.25,0],['armL',1,.3,1.05,0],['armR',1,-.3,1.05,0],['foreR',4,-.55,.75,.1]];
const dripGeo=v=>(v%=3,memo('dg'+v,()=>{const[c,d]=[['#1f9a86','#0c4a5c'],['#3a5fd0','#1a2468'],['#b04a8a','#4a1c50']][v];const P=[{t:'e',a:[0,.12,0],rad:[.52,.16,.52],col:d,g:1,b:0,k:.12},{t:'c',a:[0,.2,0],bb:[0,.9,0],r:.36,r2:.24,col:c,g:1,b:1,k:.16},{t:'e',a:[0,1.28,.02],rad:[.30,.33,.30],col:c,g:1,b:2,k:.14},{t:'c',a:[0,1.5,-.05],bb:[.03,1.82,-.22],r:.15,r2:.035,col:d,g:1,b:2,k:.12},{t:'e',a:[0,1.22,.27],rad:[.20,.22,.16],sub:1,col:'#0a0a14',b:2,k:.06},
  {t:'c',a:[.24,1.03,0],bb:[.5,.55,.12],r:.10,r2:.05,col:c,g:1,b:3,k:.1},{t:'c',a:[.5,.55,.12],bb:[.52,.35,.13],r:.05,r2:.075,col:d,g:1,b:3,k:.05},{t:'c',a:[-.24,1.03,0],bb:[-.55,.75,.1],r:.10,r2:.07,col:c,g:1,b:4,k:.1},{t:'c',a:[-.55,.75,.1],bb:[-.62,.62,.45],r:.07,r2:.06,col:c,g:1,b:5,k:.05},{t:'c',a:[-.62,.3,.5],bb:[-.62,1.45,.55],r:.028,col:'#6b4e3a',b:5,k:.01},{t:'e',a:[-.62,1.55,.62],rad:[.15,.11,.15],col:'#a8552f',b:5,k:.03},{t:'s',a:[-.62,1.64,.62],r:.12,sub:1,col:'#0a1420',b:5,k:.02}];
  for(let i=0;i<9;i++){const a=i/9*6.28,r=.40+.08*Math.sin(i*5);P.push({t:'c',a:[Math.cos(a)*r*.8,.32,Math.sin(a)*r*.8],bb:[Math.cos(a)*(r+.12),.04,Math.sin(a)*(r+.12)],r:.07,r2:.10,col:i%2?c:d,g:1,b:0,k:.08})}
  return sculpt(P,{cell:.032,nb:6,bump:.02,bf:4})}));
export class Drip extends Foe{
  constructor(G,x,z,o={}){super(G,x,z,o);const v=this.v=o.v??Math.floor(Math.random()*3);this.big=this.s>1.3;this.hp=this.max=this.big?15:5;this.r=.45*this.s;this.mass=this.big?2.4:1.2;this.armor=this.big;this.tall=2.2*this.s;this.col=[[.08,.45,.4],[.15,.25,.75],[.55,.18,.42]][v%3];this.rgb=[[.1,.9,.75],[.25,.45,1.6],[1.2,.3,.85]][v%3];
    this.rig=makeRig(null,dripBones,{geo:dripGeo(v),clay:{scale:1.8,glow:['#30ffd8','#5a80ff','#ff60c0'][v%3]}});this.m=this.rig.mat;this.mats=[this.m];this.g.add(this.rig.mesh);this.eyes=[-.08,.08].map(x=>{const e=new THREE.Mesh(sph,eyeMat('#ffd0f0'));e.scale.set(.035,.05,.03);e.position.set(x,.0,.2);this.rig.b.head.add(e);return e});this.sink=0;this.hits=0}
  get cy(){return this.y+.9*this.s}
  modify(d){this.hits++;return d}
  think(dt){const G=this.G,S=this.st;this.cd-=dt;const fx=this.dx/this.d,fz=this.dz/this.d;
    if(S==='idle'){this.gl=damp(this.gl,0,8,dt);this.face(5,dt);let sp=this.d>9?2.6:this.d<4.5?-2.9:0;this.steer(fx*sp-fz*this.side*1.1,fz*sp+fx*this.side*1.1,3,dt);if(Math.random()<dt*.3)this.side*=-1;
      if((this.d<3&&this.hits>=2||this.d<2.2&&this.t>2.2)&&this.t>.4){this.st='sink';this.t=0;this.hits=0;this.ghost=true;G.sfx('gloop',this)}
      else if(this.cd<=0&&this.d<14&&!G.player.dead&&this.take()){this.st='tell';this.t=0;G.sfx('tell2',this)}}
    else if(S==='tell'){const L=.62;this.face(8,dt);this.steer(0,0,6,dt);this.gl=smooth(0,L,this.t)*.7;if(this.t>L){this.st='go';this.t=0;G.sfx('spit',this);const n=this.big?3:1;for(let i=0;i<n;i++){const p=G.player,tt=.95+i*.08,off=(i-(n-1)/2)*2.1,tx=p.p.x+p.v.x*tt*.55-fz*off,tz=p.p.z+p.v.z*tt*.55+fx*off,sx=this.x+Math.sin(this.yaw)*.8,sz=this.z+Math.cos(this.yaw)*.8,sy=this.y+1.5*this.s,gy=G.level.ground(tx,tz,p.p.y+1,1);const gr=13;G.shoot({kind:'gob',x:sx,y:sy,z:sz,vx:(tx-sx)/tt,vz:(tz-sz)/tt,vy:(gy-sy+.5*gr*tt*tt)/tt,grav:gr,rgb:this.rgb,col:this.col,life:tt+1,rad:1.25});G.decal(tx,tz,1.25,tt,this.rgb,gy)}}}
    else if(S==='go'){this.steer(0,0,6,dt);this.gl=damp(this.gl,0,6,dt);if(this.t>.45){this.st='idle';this.t=0;this.cd=1.5+Math.random()*1.4;this.free()}}
    else if(S==='sink'){this.steer(0,0,9,dt);this.sink=smooth(0,.45,this.t);if(this.t>.8){// comes up again somewhere else
        for(let i=0;i<24;i++){const a=Math.random()*6.28,r=6+Math.random()*3,x=G.player.p.x+Math.cos(a)*r,z=G.player.p.z+Math.sin(a)*r;const h=G.level.ground(x,z,this.y+1,1.2);if(h>G.level.water+.2&&Math.abs(h-this.y)<1.6&&G.level.sd(x,z)<-1.2&&(!this.home||Math.hypot(x-this.home[0],z-this.home[1])<this.home[2])){this.x=x;this.z=z;this.y=h;break}}
        this.st='up';this.t=0;G.sfx('gloop',this);G.fx.dust(this.x,this.y+.1,this.z,8,this.col,1.6,.4,.6)}}
    else if(S==='up'){this.sink=1-smooth(0,.4,this.t);this.yaw=this.to;if(this.t>.4){this.sink=0;this.st='idle';this.t=0;this.ghost=false;this.cd=Math.min(this.cd,.5)}}
    else if(S==='stun'){this.gl=0;this.steer(0,0,5,dt);if(this.t>this.stunL){this.st='idle';this.t=.5}}else this.steer(0,0,8,dt)}
  hurt(d,...a){if(this.sink>.5)return false;return super.hurt(d,...a)}
  anim(dt){const R=this.rig,T=U.uTime.value+this.seed,S=this.st;R.zero();const w=Math.sin(T*2.4);R.set('body',.06+w*.05,0,Math.cos(T*1.7)*.07);R.set('head',.1-w*.06,Math.sin(T*.9)*.2,Math.sin(T*1.3)*.1);R.set('armL',Math.sin(T*2)*.2,0,.1);R.set('armR',-.1+Math.sin(T*1.8)*.1,0,0);let k=8;
    if(S==='tell'){R.set('body',-.35,-.4);R.set('armR',-1.4,0,-.5);R.set('foreR',-.9);R.set('head',-.2)}if(S==='go'){R.set('body',.5,.5);R.set('armR',.3,0,.2);R.set('foreR',.7);k=24}if(S==='stun'){R.set('body',-.5,0,.2);R.set('head',-.5);R.set('armL',0,0,1.2);k=22}
    R.apply(1-Math.exp(-k*dt));const q=this.sink,sq=1+Math.sin(T*3)*.03;R.mesh.scale.set((1+q*.7)/sq**.5,Math.max(.04,(1-q)*sq),(1+q*.7)/sq**.5);if(Math.random()<dt*3)this.G.fx.mix.emit(this.x+(Math.random()-.5)*.6,this.y+.9*this.s,this.z+(Math.random()-.5)*.6,0,-.2,0,.7,.08,...this.col,.9,5)}
}
/* ---------------- Mould: a walking plaster press ---------------- */
const half=memo('half',()=>{const s=1;return sculpt([{t:'b',a:[.27,.75,.02],half:[.27,.72,.42],r:.14,col:'#cfc0ac',k:.04},{t:'e',a:[.0,.98,.12],rad:[.26,.25,.27],sub:1,k:.05,col:'#8f3a26'},{t:'e',a:[0,.5,.12],rad:[.30,.36,.25],sub:1,k:.05,col:'#8f3a26'},{t:'o',a:[.27,.42,.02],R:.44,r:.05,col:'#4a3a30',k:.03},{t:'o',a:[.27,1.1,.02],R:.44,r:.05,col:'#4a3a30',k:.03},{t:'s',a:[.56,.78,.05],r:.10,col:'#b9a184',k:.06},{t:'b',a:[.0,.75,.5],half:[.05,.5,.09],r:.02,rot:[0,0,.2],sub:1,k:.02,col:'#efe4d2'}],{cell:.036,bump:.02,bf:5})});
const mirrorX=g=>{const h=g.clone(),p=h.attributes.position.array,n=h.attributes.normal.array;for(let i=0;i<p.length;i+=3){p[i]*=-1;n[i]*=-1}const x=h.index.array.slice();for(let i=0;i<x.length;i+=3)[x[i+1],x[i+2]]=[x[i+2],x[i+1]];h.setIndex(new THREE.BufferAttribute(x,1));return h};
const halfR=memo('halfR',()=>mirrorX(half));
const core=memo('core',()=>sculpt([{t:'e',a:[0,.98,.1],rad:[.20,.20,.20],col:'#a8391f',g:.5,k:.06},{t:'e',a:[0,.52,.08],rad:[.23,.30,.20],col:'#8f2f1a',g:.5,k:.1},{t:'c',a:[.18,.62,.12],bb:[.12,.35,.24],r:.07,col:'#a8391f',k:.05},{t:'c',a:[-.18,.62,.12],bb:[-.12,.35,.24],r:.07,col:'#a8391f',k:.05},{t:'e',a:[.07,1.0,.27],rad:[.035,.05,.05],sub:1,k:.02,col:'#200a06'},{t:'e',a:[-.07,1.0,.27],rad:[.035,.05,.05],sub:1,k:.02,col:'#200a06'}],{cell:.026,bump:.02,bf:7}));
const footG=memo('foot',()=>loft([{y:-.16,r:.001,c:'#4a3a30'},{y:-.16,r:.9},{y:-.1,r:1,c:'#6b5040'},{y:.0,r:.8},{y:.18,r:.5},{y:.3,r:.5},{y:.31,r:.001}],{segs:12,a:.15,b:.2}));
export class Mould extends Foe{
  constructor(G,x,z,o={}){super(G,x,z,o);this.big=this.s>1.35;this.hp=this.max=this.big?21:6;this.r=.55*this.s;this.mass=this.big?4:2;this.armor=true;this.tall=2.2*this.s;this.col=[.55,.42,.34];const m=this.m=clay({scale:2,glow:'#ff4a18'});this.mats=[m];const b=this.body=new THREE.Group();this.g.add(b);
    this.hl=new THREE.Group();this.hr=new THREE.Group();const A=new THREE.Mesh(half,m),B=new THREE.Mesh(halfR,m);for(const q of[A,B]){q.position.z=.42;q.castShadow=q.receiveShadow=true}this.hl.add(A);this.hr.add(B);this.hl.position.z=this.hr.position.z=-.42;b.add(this.hl,this.hr);this.co=new THREE.Mesh(core,m);this.co.castShadow=true;b.add(this.co);
    this.eyes=[-.07,.07].map(x=>{const e=new THREE.Mesh(sph,eyeMat('#ff9040'));e.scale.set(.03,.042,.03);e.position.set(x,1.0,.27);b.add(e);return e});this.feet=[-.22,.22].map(x=>{const f=new THREE.Mesh(footG,m);f.castShadow=true;f.position.set(x,.16,0);this.g.add(f);return f});this.op=0;this.ph=0}
  get cy(){return this.y+.75*this.s}
  modify(d,dx,dz,kind){const open=this.op>.45,front=dx*Math.sin(this.yaw)+dz*Math.cos(this.yaw)<-.2;if(open)return d*(this.big?1.6:2);if(kind==='fire')return d;if(kind==='heavy')return d*.6;if(!front)return d*.7;
    const G=this.G;G.sfx('clang',this);G.fx.spark(this.x-dx*this.r,this.cy,this.z-dz*this.r,8,[2,1.9,1.7],5);this.fl=.4;if(!G.save.hintMould){G.save.hintMould=1;G.ui.caption('Its shell is hard. Wait until it opens.',3.6)}return 0}
  think(dt){const G=this.G,S=this.st;this.cd-=dt;const fx=this.dx/this.d,fz=this.dz/this.d;let op=0;
    if(S==='idle'){this.gl=damp(this.gl,0,8,dt);this.face(4,dt);const sp=this.d>2.4?(this.big?2.3:3.3):0;const hop=Math.max(0,Math.sin(this.ph));this.steer(fx*sp*(.4+hop),fz*sp*(.4+hop),7,dt);if(this.cd<=0&&this.d<4.6&&!G.player.dead&&this.take()){this.st='tell';this.t=0;G.sfx('tell3',this)}}
    else if(S==='tell'){op=1;const L=this.big?.8:.62;this.face(this.t<L*.75?7:0,dt);this.steer(-fx*.6,-fz*.6,6,dt);this.gl=smooth(0,L,this.t)*.35;if(this.t>L){this.st='go';this.t=0;this.did=false;this.vx=Math.sin(this.yaw)*(this.big?13:12);this.vz=Math.cos(this.yaw)*(this.big?13:12);G.sfx('lunge',this)}}
    else if(S==='go'){op=this.t<.2?1:0;if(this.t>.18&&!this.did){this.did=true;G.sfx('clap',this);G.shake(.25);G.fx.dust(this.x+Math.sin(this.yaw)*.6*this.s,this.y+.8*this.s,this.z+Math.cos(this.yaw)*.6*this.s,12,[.32,.28,.25],2.5,.5);this.got=this.hitPlayer(this.r+.8*this.s,.15)}if(this.t>.4){this.free();this.st=this.got?'rest':'stuck';this.t=0;if(!this.got)G.sfx('creak',this)}}
    else if(S==='stuck'){op=1;this.gl=.25+.15*Math.sin(this.t*18);this.steer(0,0,8,dt);if(this.t>(this.big?1.7:1.45)){this.st='idle';this.cd=.9+Math.random();G.sfx('clang',this)}}
    else if(S==='rest'){this.steer(0,0,8,dt);if(this.t>.7){this.st='idle';this.cd=1+Math.random()}}
    else if(S==='stun'){op=this.op>.4?1:0;this.steer(0,0,6,dt);if(this.t>this.stunL){this.st=op?'stuck':'idle';this.t=op?.6:0}}else this.steer(0,0,8,dt);
    this.op=damp(this.op,op,S==='go'?40:12,dt)}
  anim(dt){const S=this.st,sp=Math.hypot(this.vx,this.vz);this.ph+=dt*(S==='idle'?7:3)*(sp>.3?1:.25);const T=U.uTime.value+this.seed,o=this.op,h=Math.max(0,Math.sin(this.ph))*(S==='idle'&&sp>.4?.16:0);this.hl.rotation.y=o*1.05;this.hr.rotation.y=-o*1.05;this.body.position.y=.14+h;this.body.rotation.x=damp(this.body.rotation.x,S==='tell'?-.22:S==='go'?.35:S==='stuck'?.12+Math.sin(T*22)*.03:S==='stun'?-.3:h*.5,14,dt);this.body.rotation.z=Math.sin(this.ph*.5)*.08*(S==='idle'?1:0);for(const e of this.eyes)e.visible=o>.12;this.co.visible=o>.03;
    this.feet.forEach((f,i)=>{const p=Math.sin(this.ph+(i?1.2:0));f.position.y=.16+Math.max(0,p)*.14*(sp>.4?1:0);f.position.z=(S==='go'?.15:0)+Math.cos(this.ph+(i?1.2:0))*.10})}
}
export const KIND={shard:Shardling,drip:Drip,mould:Mould};
