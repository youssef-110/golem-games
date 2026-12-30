// The golem: body, moves, fighting.
import * as THREE from 'three';
import {makeRig,flame,Scarf} from './rig.js';
import {tube,ringPts,loft,sculpt} from './shape.js';
import {clay,U} from './clay.js';
import {damp,clamp,angDiff,lerp,smooth} from './noise.js';
export const BONES=[['hips',-1,0,.40,0],['chest',0,0,.54,0],['head',1,0,.84,0],['armL',1,.235,.74,0],['foreL',3,.335,.55,.01],['armR',1,-.235,.74,0],['foreR',5,-.335,.55,.01],['legL',0,.125,.34,0],['footL',7,.13,.15,0],['legR',0,-.125,.34,0],['footR',9,-.13,.15,0]];
export function golemPrims(){const c='#9b8f86',d='#857a73',l='#a99c91';const P=[
  {t:'e',a:[0,.41,0],rad:[.205,.16,.18],col:d,b:0,k:.07},{t:'e',a:[0,.61,-.005],rad:[.235,.205,.19],col:c,b:1,k:.09},{t:'c',a:[0,.78,0],bb:[0,.86,0],r:.12,col:c,b:2,k:.05},
  {t:'e',a:[0,1.03,0],rad:[.29,.225,.265],col:l,b:2,k:.05},{t:'o',a:[0,1.215,0],R:.165,r:.036,col:c,b:2,k:.05},{t:'s',a:[0,1.27,0],r:.15,sub:1,k:.03,col:'#2a1a14',b:2},{t:'s',a:[.155,1.27,.09],r:.055,sub:1,k:.02,col:d,b:2},
  {t:'o',a:[.3,1.05,0],R:.075,r:.03,axis:'z',col:d,b:2,k:.03},{t:'o',a:[-.3,1.05,0],R:.075,r:.03,axis:'z',col:d,b:2,k:.03},
  {t:'e',a:[.105,1.035,.262],rad:[.052,.075,.045],sub:1,k:.03,col:'#1c1210',b:2},{t:'e',a:[-.105,1.035,.262],rad:[.052,.075,.045],sub:1,k:.03,col:'#1c1210',b:2},{t:'e',a:[0,.66,.205],rad:[.05,.066,.035],sub:1,k:.03,col:'#5a4a44',b:1}];
  for(const s of[1,-1]){const L=s>0,a=L?3:5,f=a+1,g=L?7:9,h=g+1;P.push({t:'s',a:[s*.235,.735,0],r:.088,col:c,b:a,k:.05},{t:'c',a:[s*.25,.72,0],bb:[s*.335,.55,.01],r:.068,r2:.066,col:c,b:a,k:.04},{t:'c',a:[s*.335,.55,.01],bb:[s*.365,.40,.03],r:.078,r2:.10,col:l,b:f,k:.03},{t:'e',a:[s*.375,.33,.035],rad:[.105,.125,.125],col:l,b:f,k:.04},{t:'c',a:[s*.31,.36,.10],bb:[s*.30,.29,.15],r:.042,r2:.036,col:l,b:f,k:.025},
    {t:'c',a:[s*.125,.34,0],bb:[s*.13,.16,0],r:.095,r2:.085,col:d,b:g,k:.05},{t:'e',a:[s*.135,.075,.035],rad:[.105,.085,.15],col:c,b:h,k:.05})}
  return P}
let GEO=null;
export function golemBody(small=false){if(!GEO)GEO=sculpt(golemPrims(),{cell:.0165,bump:.012,bf:9,nb:11,pad:.05});const r=makeRig(null,BONES,{geo:GEO,clay:{hero:true,scale:3.2}});
  const em=new THREE.MeshBasicMaterial({color:new THREE.Color(2.1,1.25,.5)});r.eyeM=em;r.eyes=[1,-1].map(s=>{const m=new THREE.Mesh(new THREE.SphereGeometry(1,14,10),em);m.scale.set(.036,.056,.02);m.position.set(s*.105,.195,.235);r.b.head.add(m);return m});
  const th=r.thumb=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),new THREE.MeshBasicMaterial({color:new THREE.Color(1.5,.6,.16)}));th.scale.set(.03,.042,.012);th.position.set(0,.12,.178);th.visible=false;r.b.chest.add(th);
  if(!small){const n=new THREE.Mesh(tube(ringPts(.17,16,(a,q)=>[Math.cos(a)*q*1.02,Math.sin(a*2)*.012,Math.sin(a)*q*.95]),.05,{close:true,cap:false,c:'#c22a1c',segs:8}),clay({scale:3}));n.position.y=.265;n.castShadow=true;r.b.chest.add(n);r.wrap=n}
  r.flame=flame(.34);r.flame.position.y=.33;r.b.head.add(r.flame);return r}

// attack clips: keys [time,{bone:[x,y,z]},body]
const A1={len:.36,hit:.13,range:1.75,arc:.25,dmg:1,kb:4.2,lunge:5.2};const A2={len:.34,hit:.11,range:1.75,arc:.25,dmg:1,kb:4.2,lunge:5};const A3={len:.62,hit:.27,range:2.35,arc:-.35,dmg:2,kb:8.5,lunge:5.5};
export class Player{
  constructor(G){this.G=G;this.r=.30;this.rig=golemBody();this.m=this.rig.mesh;G.scene.add(this.m);this.scarf=new Scarf(G.scene);this.scarf2=new Scarf(G.scene,{n:6,w:.11,color:'#a82016'});this.p=this.m.position;this.v=new THREE.Vector3();this.yaw=Math.PI;this.safe=new THREE.Vector3();this.maxHp=5;this.hp=5;this.heat=0;this.shellT=0;this.reset()}
  reset(){this.st='move';this.t=0;this.phase=0;this.air=false;this.coyote=0;this.jb=0;this.ab=0;this.db=0;this.combo=0;this.inv=0;this.dashCd=0;this.v.set(0,0,0);this.lean=0;this.sq=0;this.dead=false;this.target=null;this.roll=0;this.stepS=0;this.m.scale.setScalar(1);this.ctrl=true;this.shell=true;this.idle=0}
  place(x,z,yaw,y){this.p.set(x,y??this.G.level.ground(x,z,50,60),z);this.safe.copy(this.p);if(yaw!=null)this.yaw=yaw;this.v.set(0,0,0);this.air=false;this.st='move';this.m.updateMatrixWorld(true);this.scarf.reset(this.p.clone().add(new THREE.Vector3(0,.8,0)));this.scarf2.reset(this.p.clone().add(new THREE.Vector3(0,.8,0)))}
  look(kilns,gold){const u=this.rig.u;u.uFired.value=kilns>=1?1:0;u.uGlazeP.value=kilns>=2?1:0;u.uGold.value=[0,.55,.8,1.05][Math.min(3,Math.floor(gold/3))]*(gold>=3?1:0);this.rig.thumb.visible=kilns>=1}
  findTarget(range,dirYaw,wide=1.9){let best=null,bs=1e9;for(const e of this.G.targets()){const dx=e.x-this.p.x,dz=e.z-this.p.z,d=Math.hypot(dx,dz)-e.r;if(d>range||Math.abs(e.y-this.p.y)>3.2)continue;const a=Math.abs(angDiff(dirYaw,Math.atan2(dx,dz)));if(a>wide)continue;const s=d+a*1.3;if(s<bs){bs=s;best=e}}return best}
  startAttack(inp,mv){const G=this.G;const want=mv.l>.2?mv.yaw:this.yaw;
    if(this.air){this.st='plunge';this.t=0;this.v.y=4.5;this.v.x*=.5;this.v.z*=.5;G.sfx('whoosh',.7);return}
    this.combo=this.st==='atk'&&this.combo<3?this.combo+1:1;this.st='atk';this.t=0;this.did=false;this.a=[A1,A2,A3][this.combo-1];
    const tg=(G.lock&&!G.lock.dead?G.lock:null)||this.findTarget(3.4,want);this.aim=tg;if(tg){this.yaw=Math.atan2(tg.x-this.p.x,tg.z-this.p.z)}else this.yaw=want;
    const d=tg?Math.hypot(tg.x-this.p.x,tg.z-this.p.z)-tg.r-.75:1;const k=clamp(d/.9,0,1.5)*this.a.lunge;this.v.x=Math.sin(this.yaw)*k;this.v.z=Math.cos(this.yaw)*k;G.sfx('swing',this.combo)}
  strike(){const G=this.G,a=this.a,fx=Math.sin(this.yaw),fz=Math.cos(this.yaw);let n=0;const mul=G.save.kilns>=3?1.5:1;
    for(const e of [...G.targets()]){const dx=e.x-this.p.x,dz=e.z-this.p.z,d=Math.hypot(dx,dz);if(d-e.r>a.range||Math.abs((e.cy??e.y+.5)-(this.p.y+.5))>(e.tall||1.9))continue;if(d>e.r+.3&&(dx*fx+dz*fz)/d<a.arc)continue;
      if(e.hurt(a.dmg*mul,d?dx/d:fx,d?dz/d:fz,a.kb,this.combo===3?'heavy':'hit')!==false)n++}
    G.breakAt(this.p.x+fx*.9,this.p.z+fz*.9,this.combo===3?1.7:1.15);
    if(this.combo===3){const x=this.p.x+fx*1.0,z=this.p.z+fz*1.0;G.fx.dust(x,this.p.y+.1,z,9,undefined,3,.6);G.fx.ringFire(x,this.p.y,z,G.save.kilns?1.3:.7,G.save.kilns?26:0);G.sfx('slam',.7);G.shake(.22)}
    if(n){this.gain(7*n);G.stop(this.combo===3?.095:.05);G.shake(this.combo===3?.34:.16);if(this.combo===3)G.fov=2.5}}
  gain(h){this.heat=clamp(this.heat+h,0,100)}
  hurt(d,fx,fz,o={}){const G=this.G;if(this.dead||this.inv>0||G.god||G.st!=='play')return false;
    const dx=this.p.x-fx,dz=this.p.z-fz,l=Math.hypot(dx,dz)||1;if(!o.soft){this.v.x=dx/l*7.5;this.v.z=dz/l*7.5;if(!this.air)this.v.y=2.5}
    if(G.save.kilns>=2&&this.shell){this.shell=false;this.shellT=11;this.inv=.9;G.fx.shards(this.p.x,this.p.y+.8,this.p.z,16,[.05,.14,.5],4);G.fx.flash(this.p.x,this.p.y+.7,this.p.z,2.4,[.4,.8,2.4],.14);G.sfx('shell');G.stop(.07);G.shake(.3);return true}
    this.hp-=d;this.inv=this.blk=G.place===1?1.4:1.1;G.hurtFx=1;G.stop(.09);G.shake(.45);G.sfx('hurt');G.fx.shards(this.p.x,this.p.y+.7,this.p.z,9,[.35,.26,.22],3.5);G.ui.hp();
    if(this.hp<=0){this.hp=0;this.die()}else{this.st='hurt';this.t=0;this.combo=0}return true}
  die(){this.dead=true;this.st='dead';this.t=0;this.G.onDeath()}
  dissolve(){const G=this.G;G.fx.splash(this.p.x,this.p.z,34,1.5);G.sfx('splash',1);if(G.god){this.place(this.safe.x,this.safe.z,this.yaw,this.safe.y);return}
    this.hp--;G.ui.hp();G.hurtFx=.8;if(this.hp<=0){this.hp=0;this.die();return}G.blink(()=>{this.place(this.safe.x,this.safe.z,this.yaw,this.safe.y);this.inv=this.blk=1.6;this.st='move';this.t=0;G.camSnap=true});this.st='sink';this.t=0;if(!G.save.hintWater){G.save.hintWater=1;G.ui.caption('Unfired clay goes soft in deep water.',3.4)}}
  update(dt,inp){const G=this.G,L=G.level,p=this.p,v=this.v;if(G.st==='menu'){this.t+=dt;this.st='move';this.air=false;v.set(0,0,0);this.gy=null;this.animate(dt,0);return}this.t+=dt;this.inv=Math.max(0,this.inv-dt);this.dashCd-=dt;const play=this.ctrl&&!this.dead&&G.st==='play';
    if(G.save.kilns>=2&&!this.shell&&(this.shellT-=dt)<=0){this.shell=true;G.sfx('shellup');G.fx.flash(p.x,p.y+.8,p.z,1.8,[.2,.5,1.6],.25)}
    const ax=play?inp.ax():[0,0],l=Math.min(1,Math.hypot(...ax)),myaw=G.camYaw+Math.atan2(ax[0],ax[1]);const mv={l,yaw:Math.atan2(Math.sin(myaw),Math.cos(myaw))};
    if(play){if(inp.hit('jump'))this.jb=.14;if(inp.hit('atk'))this.ab=.26;if(inp.hit('dash'))this.db=.16;if(inp.hit('throw'))this.throwEmber(mv);if(inp.hit('burst'))this.burst()}
    this.jb-=dt;this.ab-=dt;this.db-=dt;const s=this.st;
    const free=s==='move'||(s==='atk'&&this.t>this.a.hit+.07)||(s==='land'&&this.t>.12);
    if(this.db>0&&this.dashCd<=0&&(free||s==='atk'||s==='hurt'&&this.t>.18)&&s!=='sink'){this.db=0;this.st='dash';this.t=0;this.roll=0;const y=l>.2?mv.yaw:this.yaw;this.yaw=y;this.dy=y;this.inv=Math.max(this.inv,.38);this.dashCd=.52;this.combo=0;G.sfx('dash');G.fx.dust(p.x,p.y+.1,p.z,7);this.hitD=new Set()}
    else if(this.jb>0&&free&&(this.coyote>0)){this.jb=0;this.coyote=0;v.y=7.5;this.air=true;this.st='move';this.sq=.35;G.sfx('jump');G.fx.dust(p.x,p.y,p.z,4)}
    else if(this.ab>0&&(s==='move'||s==='land'||(s==='atk'&&this.t>this.a.hit+(this.combo===3?.26:.10)))){this.ab=0;this.startAttack(inp,mv)}
    // sideways speed
    let tx=0,tz=0,k=12;const S=this.st;
    if(S==='move'){const sp=5.6*l;tx=Math.sin(mv.yaw)*sp;tz=Math.cos(mv.yaw)*sp;k=this.air?5:l>.1?13:16;if(l>.1)this.yaw+=angDiff(this.yaw,mv.yaw)*(1-Math.exp(-14*dt))}
    else if(S==='atk'){k=9;if(!this.did&&this.t>=this.a.hit){this.did=true;this.strike()}if(this.t>=this.a.len){this.st='move';this.t=0}}
    else if(S==='dash'){const q=this.t/.40,sp=lerp(12.8,5.2,q*q);v.x=Math.sin(this.dy)*sp;v.z=Math.cos(this.dy)*sp;tx=v.x;tz=v.z;this.roll=q;if(G.save.kilns>=2)for(const e of G.targets())if(!this.hitD.has(e)&&Math.hypot(e.x-p.x,e.z-p.z)<e.r+.75){this.hitD.add(e);e.hurt(1,Math.sin(this.dy),Math.cos(this.dy),5,'dash')}
      G.breakAt(p.x,p.z,.6);if(this.t>=.40){this.st='move';this.t=0}}
    else if(S==='plunge'){if(this.t>.18){v.y=-19}if(this.t<.18)k=2;if(!this.air){this.st='land';this.t=0;this.a=A3;this.combo=3;this.yaw=this.yaw;let n=0;const mul=G.save.kilns>=3?1.5:1;for(const e of[...G.targets()]){const dx=e.x-p.x,dz=e.z-p.z,d=Math.hypot(dx,dz);if(d-e.r<2.1&&Math.abs((e.cy??e.y+.5)-p.y-.5)<(e.tall||2)){e.hurt(2*mul,dx/(d||1),dz/(d||1),8,'heavy');n++}}G.breakAt(p.x,p.z,2);G.fx.dust(p.x,p.y+.1,p.z,16,undefined,4,.7);G.fx.ringFire(p.x,p.y,p.z,1.2,G.save.kilns?26:0);G.shake(.4);G.sfx('slam',1);if(n){G.stop(.09);this.gain(8*n)}this.combo=0}}
    else if(S==='land'){k=16;if(this.t>.26){this.st='move';this.t=0}}
    else if(S==='hurt'){k=5;if(this.t>.34){this.st='move';this.t=0}}
    else if(S==='throw'){k=12;if(!this.did&&this.t>.13){this.did=true;this.release()}if(this.t>.32){this.st='move';this.t=0}}
    else if(S==='burst'){k=20;if(!this.did&&this.t>.42){this.did=true;this.boom()}if(this.t>.8){this.st='move';this.t=0}}
    else if(S==='sink'||S==='dead'){k=8}
    if(S!=='dash'){v.x=damp(v.x,tx,k,dt);v.z=damp(v.z,tz,k,dt)}
    if(S!=='sink')v.y-=(v.y<0?25:20)*dt*(S==='move'&&this.air&&v.y>0&&play&&!inp.down('jump')?1.9:1);v.y=Math.max(v.y,-22);
    if(this.G.freezeHero){v.x=v.z=0}
    // move, walls, ground
    if(!isFinite(v.x+v.z)){console.error('bad speed',this.st,v.x,v.z);v.x=v.z=0}const n=Math.min(12,Math.ceil(Math.hypot(v.x,v.z)*dt/.12)||1);for(let i=0;i<n;i++){const ox=p.x,oz=p.z;p.x+=v.x*dt/n;p.z+=v.z*dt/n;L.push(p,this.r,1.1,this.air?.25:.45);const h=L.hAt(p.x,p.z);if(h>p.y+(this.air?.25:.5)){// steep bank: slide along it
        const gx=L.hAt(p.x+.2,p.z)-L.hAt(p.x-.2,p.z),gz=L.hAt(p.x,p.z+.2)-L.hAt(p.x,p.z-.2),q=Math.hypot(gx,gz)||1;p.x=ox-gx/q*.02;p.z=oz-gz/q*.02}}
    for(const e of G.enemies)if(!e.dead&&!e.ghost&&S!=='dash'){const dx=p.x-e.x,dz=p.z-e.z,d=Math.hypot(dx,dz),m=e.r+this.r;if(d<m&&d>1e-3&&Math.abs(e.y-p.y)<1.4){p.x=e.x+dx/d*m;p.z=e.z+dz/d*m}}
    const step=this.air?.12:.5,g=L.ground(p.x,p.z,p.y,step);const was=this.air;
    if(S!=='sink'){p.y+=v.y*dt;const wade=g<L.water-.62;if(p.y<=g||(!was&&v.y<=0&&p.y-g<.42&&!wade)){if(was&&v.y<-4){this.sq=clamp(-v.y*.035,.1,.5);G.sfx('land',clamp(-v.y/12,.2,1));G.fx.dust(p.x,g,p.z,5)}if(g>=L.water-.62||p.y>L.water){p.y=g;v.y=0;this.air=false}}else this.air=true;
      if(p.y<L.water-.62&&!this.dead)this.dissolve()}else{p.y-=dt*1.1}
    this.coyote=this.air?this.coyote-dt:.11;
    if(!this.air&&g>L.water-.1&&S!=='sink'&&!this.dead){const h=L.hit;if((!h||!h.move)&&(this.safeT=(this.safeT||0)-dt)<=0&&L.ground(p.x+.6,p.z,p.y+.1)>g-.4&&L.ground(p.x-.6,p.z,p.y+.1)>g-.4&&L.ground(p.x,p.z+.6,p.y+.1)>g-.4&&L.ground(p.x,p.z-.6,p.y+.1)>g-.4){this.safe.copy(p);this.safeT=.15}}
    this.surface=L.hit?'wood':g<L.water+.05?'wet':'stone';this.animate(dt,l);this.gy=g}
  throwEmber(mv){const G=this.G;if(G.save.kilns<1||this.air||!['move','atk'].includes(this.st))return;if(this.heat<20){G.sfx('empty');G.ui.heatShake();return}this.heat-=20;const y=mv.l>.2?mv.yaw:G.camYaw+Math.PI;const tg=(G.lock&&!G.lock.dead?G.lock:null)||this.findTarget(15,G.camYaw+Math.PI,.9)||this.findTarget(15,y,1.2);this.aim=tg;this.yaw=tg?Math.atan2(tg.x-this.p.x,tg.z-this.p.z):y;this.st='throw';this.t=0;this.did=false;this.combo=0}
  release(){const G=this.G,f=Math.sin(this.yaw),c=Math.cos(this.yaw);G.shoot({x:this.p.x+f*.5,y:this.p.y+.85,z:this.p.z+c*.5,vx:f*17,vy:this.aim?0:.6,vz:c*17,tg:this.aim,mine:true,dmg:2*(G.save.kilns>=3?1.5:1)});G.sfx('ember')}
  burst(){const G=this.G;if(G.save.kilns<3||this.heat<100||this.air||!['move','atk'].includes(this.st)){if(G.save.kilns>=3&&this.heat<100){G.ui.heatShake();G.sfx('empty')}return}this.st='burst';this.t=0;this.did=false;this.inv=1.2;this.heat=0;G.sfx('charge')}
  boom(){const G=this.G,p=this.p;G.sfx('boom');G.shake(.9);G.stop(.12);G.fx.flash(p.x,p.y+.8,p.z,7,[2.6,1.4,.6],.22);for(const r of[2.2,4,5.6])G.fx.ringFire(p.x,p.y+.1,p.z,r,50);G.fx.ember(p.x,p.y+1,p.z,60,6,.2);for(const e of[...G.targets()]){const dx=e.x-p.x,dz=e.z-p.z,d=Math.hypot(dx,dz);if(d-e.r<6)e.hurt(8,dx/(d||1),dz/(d||1),11,'fire')}G.breakAt(p.x,p.z,5)}
  animate(dt,l){const R=this.rig,t=this.t,S=this.st,p=this.p,G=this.G;R.zero();const sp=Math.hypot(this.v.x,this.v.z),T=U.uTime.value;let k=16,hy=0,pitch=0,rollX=0;
    this.sq=damp(this.sq,0,9,dt);
    if(this.poseFn){k=8;this.poseFn(R,T,this);hy=this.poseY||0}
    else if(S==='move'&&!this.air){if(sp>.4){this.idle=0;const st=1.32;this.phase+=sp*dt/st*Math.PI*2*.5;const f=this.phase,a=clamp(sp/5.6),s=Math.sin(f),c=Math.cos(f);
          R.set('legL',-s*1.0*a,0,.05);R.set('legR',s*1.0*a,0,-.05);R.set('footL',Math.max(0,-c)*1.15*a+.1,0,0);R.set('footR',Math.max(0,c)*1.15*a+.1,0,0);
          R.set('armL',s*.95*a-.1,0,.25);R.set('armR',-s*.95*a-.1,0,-.25);R.set('foreL',-.75*a-.2*s,0,0);R.set('foreR',-.75*a+.2*s,0,0);R.set('chest',.16*a,s*.16*a,0);R.set('hips',.05,-s*.12*a,c*.05*a);R.set('head',-.12*a,-s*.06,Math.sin(f*2)*.03);hy=Math.abs(Math.cos(f))*.075*a-.03;k=26;
          const n=Math.floor(f/Math.PI);if(n!==this.stepS){this.stepS=n;G.sfx('step',this.surface);if(this.surface==='wet')G.fx.splash(p.x,p.z,3,.35);else if(l>.5)G.fx.dust(p.x,p.y+.03,p.z,1,undefined,.5,.28,.2)}}
        else{this.idle+=dt;const b=Math.sin(T*2.1);R.set('chest',.02+b*.025,0,0);R.set('armL',.05,0,.12+b*.03);R.set('armR',.05,0,-.12-b*.03);R.set('foreL',-.3,0,0);R.set('foreR',-.3,0,0);R.set('head',-b*.02,Math.sin(T*.6)*Math.sin(T*.23)*.5,0);
          const q=this.idle%9;if(q>6&&q<8.4){R.set('armR',-1.5,.3,-.1);R.set('foreR',-1.5,0,0);R.set('foreL',-1.2,0,0);R.set('head',.45,-.25,0)}k=9}}
    else if(S==='move'&&this.air||S==='land'&&t<0){const u=this.v.y>0;R.set('armL',u?-.4:-.2,0,u?.7:1.5);R.set('armR',u?-.4:-.2,0,u?-.7:-1.5);R.set('foreL',-.6);R.set('foreR',-.6);R.set('legL',u?-.9:-.35);R.set('footL',u?1.2:.5);R.set('legR',u?.1:-.1);R.set('footR',u?.8:.4);R.set('head',u?-.15:.2);k=14}
    else if(S==='atk'){const a=this.a,q=t/a.len;k=34;if(this.combo<3){const s=this.combo===1?1:-1,A=s>0?'armR':'armL',F=s>0?'foreR':'foreL',B=s>0?'armL':'armR',H=s>0?'foreL':'foreR';const w=t<a.hit*.55;
          if(w){R.set(A,.7,0,-s*1.1);R.set(F,-1.7);R.set(B,-.6,0,s*.3);R.set(H,-1);R.set('chest',.05,-s*.75);R.set('hips',0,-s*.3);R.set('head',0,s*.6)}else{const o=smooth(.45,1,q);R.set(A,-1.55+o*.8,s*.35,-s*.15);R.set(F,-.12-o*.6);R.set(B,.6,0,s*.5);R.set(H,-1.2);R.set('chest',.25-o*.15,s*(.75-o*.5));R.set('hips',.08,s*.35);R.set('head',-.1,-s*.45)}
          R.set('legL',s>0?-.55:.5);R.set('legR',s>0?.5:-.55);R.set('footL',s>0?.4:.3);R.set('footR',s>0?.3:.4)}
        else{if(t<a.hit*.72){R.set('armL',-2.9,0,.25);R.set('armR',-2.9,0,-.25);R.set('foreL',-.5);R.set('foreR',-.5);R.set('chest',-.4);R.set('head',-.2);R.set('legL',-.5);R.set('legR',.3);hy=.16*smooth(0,a.hit*.7,t)}else{const o=smooth(.6,1,q);R.set('armL',-.95+o*.6,0,-.12);R.set('armR',-.95+o*.6,0,.12);R.set('foreL',-.1);R.set('foreR',-.1);R.set('chest',.75-o*.5);R.set('head',-.35);R.set('legL',-.95+o*.6);R.set('footL',1.0-o*.6);R.set('legR',.35);R.set('footR',.6);hy=-.11*(1-o)}}}
    else if(S==='dash'){rollX=smooth(0,1,this.roll)*Math.PI*2;k=30;R.set('armL',-1.3,0,-.2);R.set('armR',-1.3,0,.2);R.set('foreL',-1.6);R.set('foreR',-1.6);R.set('legL',-1.7);R.set('legR',-1.7);R.set('footL',2);R.set('footR',2);R.set('chest',.6);R.set('head',.6);hy=-.02}
    else if(S==='plunge'){k=26;const w=t<.18;R.set('armL',w?-2.9:-.8,0,w?.2:-.1);R.set('armR',w?-2.9:-.8,0,w?-.2:.1);R.set('chest',w?-.4:.6);R.set('legL',-1.0);R.set('legR',-1.0);R.set('footL',1.6);R.set('footR',1.6)}
    else if(S==='land'){R.set('chest',.6);R.set('armL',-.8,0,.3);R.set('armR',-.8,0,-.3);R.set('legL',-1.0);R.set('legR',.3);R.set('footL',1.0);R.set('footR',.6);R.set('head',-.4);hy=-.1;k=30}
    else if(S==='hurt'){R.set('chest',-.45);R.set('head',-.3);R.set('armL',.5,0,1);R.set('armR',.5,0,-1);R.set('foreL',-.8);R.set('foreR',-.8);R.set('legL',-.3);k=26}
    else if(S==='throw'){const w=t<.12;R.set('armR',w?1:-1.7,0,-.3);R.set('foreR',w?-1.8:-.1);R.set('chest',w?-.1:.3,w?-.7:.6);R.set('armL',-.9,0,.3);R.set('foreL',-.7);R.set('legL',-.4);R.set('legR',.4);k=32}
    else if(S==='burst'){const w=t<.42;if(w){R.set('chest',.9);R.set('head',.5);R.set('armL',-1,0,-.5);R.set('armR',-1,0,.5);R.set('foreL',-1.7);R.set('foreR',-1.7);R.set('legL',-1);R.set('legR',-1);R.set('footL',1.6);R.set('footR',1.6);hy=-.13;p.y+=0;if(Math.random()<.7)G.fx.ember(p.x,p.y+.7,p.z,2,2,.12)}else{R.set('chest',-.5);R.set('head',-.5);R.set('armL',0,0,2);R.set('armR',0,0,-2);hy=.05}k=22}
    else if(S==='dead'||S==='sink'){R.set('chest',1.1);R.set('head',.7);R.set('armL',-.7,0,.3);R.set('armR',-.7,0,-.3);R.set('legL',-1.4);R.set('legR',-1.4);R.set('footL',1.9);R.set('footR',1.9);hy=-.16;k=7;if(S==='dead'){const q=smooth(.3,1.6,t);this.m.scale.set(1+q*.5,1-q*.62,1+q*.5)}}
    R.apply(1-Math.exp(-k*dt));const b=R.b.hips;b.position.y=damp(b.position.y,.40+hy-this.sq*.14,22,dt);
    const m=this.m;m.rotation.order='YXZ';m.rotation.y=this.yaw;if(S!=='dead'){const q=1-this.sq*.28;m.scale.set(1+this.sq*.16,q,1+this.sq*.16)}
    // the roll turns round the belly, not the feet
    if(rollX){const c=.45,y=c-c*Math.cos(rollX),z=-c*Math.sin(rollX);b.rotation.x+=rollX;b.position.z=0}else b.position.z=0;
    const bl=(T%4.3)<.12||S==='hurt'||S==='dead'?.12:1;for(const e of R.eyes){e.scale.y=damp(e.scale.y,.056*bl,40,dt);e.visible=G.flameOn!==false}
    const life=S==='dead'?0:1,h=this.heat/100;const fs=(.20+.34*h)*(.9+.1*Math.sin(T*13));R.flame.scale.set(fs*.85*life,fs*1.15*life,1);R.flame.visible=G.flameOn!==false;const e=S==='dead'?.12:1;R.eyeM.color.setRGB(2.1*e,1.25*e,.5*e);
    const u=R.u;u.uFlash.value=0;this.blk=Math.max(0,(this.blk||0)-dt);m.visible=!(this.blk>0&&S!=='dash'&&S!=='burst'&&G.st==='play'&&Math.floor(T*16)%2&&!this.dead);u.uShell.value=damp(u.uShell.value,this.shell?1:0,8,dt);u.uGlow.value=S==='burst'&&t<.42?t*1.5:0;U.uHero.value.set(p.x,p.y,p.z,clamp(1-(p.y-(this.gy??p.y))*.8,0,1));
    m.updateMatrixWorld(true);const hl=G.world.heroLight;hl.position.set(p.x+Math.sin(this.yaw)*.3,p.y+1.65,p.z+Math.cos(this.yaw)*.3);hl.intensity=damp(hl.intensity,(G.flameOn===false?0:(2.6+2.6*h)*life),6,dt);
    const an=new THREE.Vector3(.06,.25,-.17).applyMatrix4(R.b.chest.matrixWorld),an2=new THREE.Vector3(-.06,.25,-.17).applyMatrix4(R.b.chest.matrixWorld),side=new THREE.Vector3(Math.cos(this.yaw),0,-Math.sin(this.yaw)),back=new THREE.Vector3(-Math.sin(this.yaw),0,-Math.cos(this.yaw));
    if(dt>0){this.scarf.update(dt,an,side,back,this.gy);this.scarf2.update(dt,an2,side,back,this.gy)}
    if(Math.random()<dt*(3+h*14)&&life&&G.flameOn!==false){const q=new THREE.Vector3(0,.5,0).applyMatrix4(R.b.head.matrixWorld);G.fx.ember(q.x,q.y,q.z,1,.35,.05)}}
}
