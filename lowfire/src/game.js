// Rules of the game: places, fights, lamps, gates, camera, dying, saving.
import * as THREE from 'three';
import {World} from './world.js';
import {PLACES} from './places.js';
import {Player} from './golem.js';
import {KIND} from './foes.js';
import {Boss} from './boss.js';
import {P} from './dress.js';
import {clay,U} from './clay.js';
import {flame} from './rig.js';
import {Input} from './input.js';
import {UI} from './ui.js';
import {Audio} from './audio.js';
import {Story} from './story.js';
import * as Save from './save.js';
import {damp,clamp,lerp,angDiff,smooth} from './noise.js';
const V=THREE.Vector3;
export class Game{
  constructor(canvas){this.world=new World(canvas);this.scene=this.world.scene;this.fx=this.world.fx;this.set=Save.settings();this.audio=new Audio(this.set);this.input=new Input(canvas);this.save=Save.fresh();
    this.st='boot';this.enemies=[];this.shots=[];this.decals=[];this.waves=[];this.drops=[];this.objs=[];this.breaks=[];this.tokens=0;this.stopT=0;this.slowT=0;this.slowK=1;this.shk=0;this.hurtFx=0;this.fov=0;this.camYaw=0;this.camPitch=.22;this.camD=5.4;this.camP=new V();this.camT=new V();this.fade=1;this.fadeTo=0;this.fadeK=2.2;this.timers=[];
    this.player=new Player(this);this.ui=new UI(this);this.story=new Story(this);this.level=null;this.lock=null;this.fps=60;
    this.input.onkey=(a,ev)=>this.key(a,ev);this.input.onunlock=()=>{if(this.st==='play'&&!this.noAutoPause)this.pause()};this.input.onblur=()=>{if(this.st==='play'&&!this.noAutoPause)this.pause()}}
  // ---- small helpers the actors use
  sfx(n,a,b){this.audio.play(n,a,b,this)}
  stop(t){this.stopT=Math.max(this.stopT,t)}
  slow(k,t){this.slowK=k;this.slowT=t}
  shake(a){if(this.set.shake)this.shk=Math.min(1.2,Math.max(this.shk,a))}shakeMin(a){if(this.set.shake)this.shk=Math.max(this.shk,a)}
  after(t,f){this.timers.push([t,f])}
  say(s,t){this.ui.caption(s,t)}
  blink(f){this.fadeTo=1;this.fadeK=9;this.after(.32,()=>{f();this.fadeTo=0;this.fadeK=5})}
  targets(){const o=this.enemies.filter(e=>!e.dead&&!e.ghost);if(this.boss)o.push(...(this.st==='play'?this.boss.targets():[]));return o}
  store(){if(!this.noSave)Save.store(this.save)}
  // ---- loading a place
  load(id,shrine=-1){const s=this.save;this.clearAll();const def=PLACES[id];this.place=id;this.def=def;this.level=this.world.load(def);const L=this.level,D=this.D=def.setup(L);s.place=id;s.shrine=shrine;
    const add=(g,x,y,z,ry=0,sc=1)=>{const m=new THREE.Mesh(g,L.mat);m.position.set(x,y,z);m.rotation.y=ry;m.scale.setScalar(sc);m.castShadow=m.receiveShadow=true;L.group.add(m);this.objs.push(m);return m};
    this.add=add;const key=n=>id+':'+n;this.key_=key;
    this.shr=(D.shrines||[]).map(([x,z],i)=>{const y=L.hAt(x,z);add(P.shrineLamp(),x,y,z);L.cyl(x,z,.62,-9,y+1.3,{see:1});const f=flame(1.25);f.position.set(x,y+1.25,z);L.group.add(f);const o={x,z,y,f,i,lit:s.seen[key('s'+i)]?1:0};o.l=this.lightDyn(x,y+2.1,z,'#ff8a3a',20,14,o.lit);f.visible=!!o.lit;return o});
    this.gates=(D.gates||[]).map(g=>{const y=L.ground(g.x,g.z,9,20);add(P.gatePosts(g.w,4),g.x,y,g.z,g.ry);const m=add(P.gate(g.w,3.3),g.x,y,g.z,g.ry);const c=L.box(g.x,g.z,g.w/2+.8,.3,g.ry,-9,y+4,{wall:1,see:1});for(const q of[-1,1])L.cyl(g.x+Math.cos(g.ry)*q*(g.w/2+.55),g.z-Math.sin(g.ry)*q*(g.w/2+.55),.62,-9,y+5,{see:1});const o={...g,m,c,y,k:0,open:false};if(s.cleared.includes(key(g.opens))){o.open=true;o.k=1;c.on=false;m.position.y=y-3.6}return o});
    this.enc=(D.enc||[]).map(e=>({...e,on:false,done:s.cleared.includes(key(e.id)),w:0}));
    this.gold=(D.gold||[]).map(([x,z,y],i)=>{const has=s.gold.includes(key(i));if(has)return{has};const yy=(y??L.ground(x,z,12,20))+.75;const m=add(P.memo('goldshard',()=>P.loft([{y:-.22,r:.001,c:P.C.gold,g:1,e:1.09},{y:-.1,r:1,c:P.C.gold,g:1,e:1.09},{y:.12,r:.8,g:1,e:1.09},{y:.26,r:.001,g:1,e:1.09}],{segs:5,a:.2,b:.05})),x,yy,z);return{m,x,z,y:yy,i,l:this.lightDyn(x,yy+.2,z,'#ffc050',7,7,1,1.2)}});
    this.valves=(D.valves||[]).map(([x,z,ry],i)=>{const y=L.hAt(x,z);add(P.valveBase(),x,y,z,ry);const w=add(P.valveWheel(),x+Math.sin(ry)*.6,y+1.4,z+Math.cos(ry)*.6,ry);L.cyl(x,z,.55,-9,y+1.8,{see:1});return{x:x+Math.sin(ry)*1.1,z:z+Math.cos(ry)*1.1,y,w,i,done:s.valves.includes(key(i)),l:this.lightDyn(x,y+2.3,z,s.valves.includes(key(i))?'#60ffd0':'#ff70c0',8,8,1,1.4)}});
    this.crumbs=(D.crumble||[]).map(([x,y,z,r=1.15])=>{const m=add(P.memo('crumb',()=>P.loft([{y:-.42,r:.001,c:P.C.umber},{y:-.4,r:.55},{y:-.22,r:.85,c:P.C.terra},{y:-.05,r:1.0,c:'#b8623c'},{y:0,r:.94},{y:0,r:.001}],{segs:9,disp:(t,i)=>Math.sin(t*3+i)*.05})),x,y,z,x*3,r);const c=L.cyl(x,z,r*.95,y-.4,y,{see:1});return{m,c,y,x,z,t:0,st:0}});
    this.lids=(D.lids||[]).map(([x,y,z,r=1.2,v])=>{const m=add(P.memo('lid'+(v||0),()=>P.vessel([{y:-4,r:.18,c:P.C.umber},{y:-.5,r:.22},{y:-.3,r:.7,c:P.C.buff},{y:-.06,r:1.02,c:v?P.C.copper:P.C.cobalt,g:.9},{y:.02,r:1,g:.95},{y:.03,r:.72,g:.9},{y:.02,r:.001,g:.95}],{segs:26,steps:3})),x,y,z,0,r);const c=L.cyl(x,z,r*.96,y-.4,y,{see:1});return{m,c,x,z,y}});
    if(D.water!=null){L.water=D.water}if(D.valves&&this.valves.every(v=>v.done))L.water=D.drained;L.use();
    this.breaks=(L.breakSpots||[]).map(([x,z,k,v])=>{const y=L.hAt(x,z);const s=k==='cup'||k==='bowl'?1.5:.95;const m=add(P.pot(k,v),x,y,z,x*7,s);const c=L.cyl(x,z,.34,-9,y+.8,{see:1});return{m,c,x,z,y}});
    if(D.kiln){const k=D.kiln;this.kf=[-.55,0,.55].map((o,i)=>{const f=flame(i===1?2.0:1.4);f.position.set(k.x+o,k.y+.1,k.z+.35);f.visible=false;L.group.add(f);return f});k.l=this.lightDyn(k.x,k.y+1.5,k.z+1.6,'#ff7a2a',26,20,0,5);k.l.pri=12}
    if(D.boss){this.boss=new Boss(this,{...D.boss,light:this.lightDyn(0,3,-20,'#ff8a30',30,16,0,4)});this.boss.light.pri=20}
    this.world.halosRebuild();this.maxTok=id===1?1:2;
    const sp=shrine>=0&&this.shr[shrine]?{x:this.shr[shrine].x+(D.shrines[shrine][2]??1.3),z:this.shr[shrine].z+(D.shrines[shrine][3]??1.3),yaw:D.shrines[shrine][4]??Math.PI}:D.spawn;
    const pl=this.player;pl.reset();this.refresh();pl.hp=pl.maxHp;pl.heat=s.kilns?50:0;pl.place(sp.x,sp.z,sp.yaw);this.camYaw=sp.yaw+Math.PI;this.camPitch=.2;this.camSnap=true;this.warm();this.ui.hp();this.store();this.world.fx.motes.visible=true;this.audio.music(D.music||id);this.audio.ambience(id)}
  // build and compile everything this place will throw at us now, so nothing stutters later
  warm(){const kinds=new Set();for(const e of this.enc)for(const w of e.waves)for(const q of w)kinds.add(q[0]);if(this.boss)kinds.add('shard');const q=this.sfx;this.sfx=()=>{};const wx=this.player.p.x,wz=this.player.p.z-3,wy=this.player.p.y;const tmp=[...kinds].flatMap(k=>[0,1,2,3].map(v=>this.spawn(k,wx+v-1.5,wz,{v})));for(const kind of['gob','pot','ember'])this.shoot({kind:kind==='ember'?undefined:kind,x:wx,y:wy+3,z:wz,vx:0,vy:0,vz:0,col:[1,1,1],rgb:[1,1,1]});this.decal(wx,wz,1,1,[1,1,1],wy);this.drop(wx,wy+1,wz);this.waves.push({x:wx,z:wz,r:1,max:2,sp:1,y:wy,hit:true});
    this.things(0);for(const f of this.kf||[])f.visible=true;for(const e of tmp){e.g.position.set(e.x,e.y,e.z);e.g.scale.setScalar(1)}const kk=this.D.kiln;if(kk)for(const f of this.kf)f.position.set(wx,wy,wz);const o=this.shot;this.shot=null;this.camera(0);this.camSnap=true;this.shot=o;this.world.update(0,this.player.p);this.world.render();if(kk)this.kf.forEach((f,i)=>f.position.set(kk.x+(i-1)*.55,kk.y+.1,kk.z+.35));for(const f of this.kf||[])f.visible=false;
    for(const e of tmp)e.remove();this.enemies=[];for(const s of this.shots)this.scene.remove(s.m);this.shots=[];for(const d of this.decals)this.scene.remove(d.m);this.decals=[];for(const d of this.drops)this.scene.remove(d.m);this.drops=[];for(const w of this.waves)this.scene.remove(w.m);this.waves=[];this.tokens=0;this.sfx=q;this.fx.add.clear();this.fx.mix.clear()}
  lightDyn(x,y,z,c,i,r,on,halo=2.6){const l=this.level.light(x,y,z,c,i,r,{on:on,want:on,halo});return l}
  refresh(){const s=this.save,g=s.gold.length;const old=this.player.maxHp;this.player.maxHp=5+Math.floor(g/3);if(this.player.maxHp>old)this.player.hp=this.player.maxHp;this.player.look(s.kilns,g)}
  clearAll(){for(const e of this.enemies)e.remove();this.enemies=[];for(const q of this.shots)this.scene.remove(q.m);this.shots=[];for(const d of this.decals)this.scene.remove(d.m);this.decals=[];for(const w of this.waves)if(w.m)this.scene.remove(w.m);this.waves=[];for(const d of this.drops)this.scene.remove(d.m);this.drops=[];this.boss?.remove();this.boss=null;this.objs=[];this.breaks=[];this.tokens=0;this.lock=null;this.timers=[];this.bossOn=false;this.useT=null;this.combat=0}
  // ---- flow
  newGame(){Save.wipe();this.save=Save.fresh();this.begin(1,-1,true)}
  cont(){this.save=Save.load()||Save.fresh();if(this.save.won){this.save.won=false}this.begin(this.save.place,this.save.shrine,this.save.place===1&&!this.save.intro)}
  begin(id,shrine,intro){this.ui.menu(null);this.input.want=true;this.input.lock();this.audio.resume();this.fade=1;this.fadeTo=0;this.fadeK=1.6;this.load(id,shrine);this.st='play';this.ui.hud(true);if(intro){this.story.intro()}else{this.ui.title(this.def.name)}}
  toMenu(){this.clearAll();this.st='menu';this.input.want=false;this.input.unlock();this.ui.hud(false);this.story.menu();this.ui.menu('main')}
  pause(){if(this.st!=='play'&&this.st!=='cut')return;this.prev=this.st;this.st='pause';this.input.want=false;this.input.unlock();this.ui.menu('pause');this.sfx('ui');this.audio.duck(true)}
  unpause(){this.st=this.prev||'play';this.ui.menu(null);this.input.want=true;this.input.lock();this.audio.duck(false);this.input.end()}
  key(a){if(a==='pause'){if(this.st==='play'||this.st==='cut')this.pause();else if(this.st==='pause')this.ui.back()}}
  onDeath(){const fk=this.place+':'+this.save.shrine;this.falls=this.fallK===fk?this.falls+1:1;this.fallK=fk;this.sfx('death');this.slow(.35,.9);this.lock=null;this.save.deaths++;this.st='dead';this.audio.combat(0);this.after(1.9,()=>{this.ui.dead(true);this.deadT=0;this.canRetry=true});this.store()}
  retry(){if(!this.canRetry)return;this.canRetry=false;this.sfx('ok');this.fadeTo=1;this.fadeK=5;this.after(.5,()=>{this.ui.dead(false);this.load(this.place,this.save.shrine);this.st='play';this.fade=1;this.fadeTo=0;this.fadeK=1.8;this.ui.caption('Shaped again.',2)})}
  // ---- fights
  spawn(t,x,z,o={}){const e=new KIND[t](this,x,z,o);this.enemies.push(e);return e}
  onKill(e){const p=this.player;p.gain(10);const n=e.big?3:Math.random()<(p.hp<=2?.9:.42)?1:0;for(let i=0;i<n;i++)this.drop(e.x,e.cy,e.z);if(this.lock===e)this.lock=null;const left=this.enemies.filter(q=>!q.dead).length;const en=this.enc.find(q=>q.on&&!q.done);if(!left&&en&&en.w>=en.waves.length)this.slow(.25,.42)}
  drop(x,y,z){const m=new THREE.Mesh(P.memo('lump',()=>P.sculpt([{t:'e',a:[0,0,0],rad:[.16,.13,.15],col:'#c9b8a8',k:.05},{t:'e',a:[.06,.05,.12],rad:[.05,.04,.05],sub:1,col:'#7a6a60',k:.04}],{cell:.03,bump:.03,bf:9})),this.level.mat);m.position.set(x,y,z);m.castShadow=true;this.scene.add(m);const a=Math.random()*6.28;this.drops.push({m,vx:Math.cos(a)*2,vz:Math.sin(a)*2,vy:5,t:0})}
  shoot(o){const s={life:2,rad:.4,...o};s.m=s.kind==='gob'?new THREE.Mesh(P.memo('gob',()=>P.loft([{y:-1,r:.001,c:'#ffffff',g:1},{y:-.7,r:.7},{y:0,r:1},{y:.7,r:.7},{y:1,r:.001}],{segs:14})),this.level.mat):s.kind==='pot'?new THREE.Mesh(P.pot('crock',2),this.level.mat):flame(.75);if(s.kind==='gob'){s.m.scale.setScalar(.2);const mm=clay({scale:2,glow:'#fff'});mm.color.setRGB(...s.col.map(v=>v*1.4));mm.userData.u.uGlowC.value.setRGB(...s.rgb);mm.userData.u.uGlow.value=.5;s.m.material=mm}s.m.position.set(s.x,s.y,s.z);this.scene.add(s.m);this.shots.push(s)}
  decal(x,z,r,dur,c,y,follow){const m=new THREE.Mesh(P.memo('disc',()=>new THREE.PlaneGeometry(2,2).rotateX(-Math.PI/2)),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{q:{value:0},c:{value:new THREE.Color(...c)},pd:{value:0},uTime:U.uTime,uNoise:U.uNoise},vertexShader:`varying vec2 v;void main(){v=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 v;uniform float q,pd,uTime;uniform vec3 c;uniform mediump sampler3D uNoise;void main(){float r=length(v);if(r>1.)discard;float n=texture(uNoise,vec3(v*.3,uTime*.1)).a;float a;if(pd>.5){float e=1.-smoothstep(.62+n*.3,.72+n*.3,r);a=e*(.25+.5*smoothstep(.35,.7,n))*(1.-smoothstep(.8,1.,q));}else{a=smoothstep(.90,.96,r)*(1.-smoothstep(.97,1.,r))*1.1+step(r,q)*.22+smoothstep(.06,.0,abs(r-q))*.6;a*=.7+.3*n;}gl_FragColor=vec4(c*a,1.);}`}));m.position.set(x,(y??this.level.ground(x,z,this.player.p.y+1,1))+.13,z);m.scale.setScalar(r);m.renderOrder=6;this.scene.add(m);const d={m,x,z,r,dur,t:0,follow};this.decals.push(d);return d}
  breakAt(x,z,r){for(const b of this.breaks)if(!b.gone&&Math.hypot(b.x-x,b.z-z)<r+.35){b.gone=true;b.m.visible=false;b.c.on=false;this.sfx('pot',b);this.fx.shards(b.x,b.y+.4,b.z,16,[.45,.32,.26],3.6);this.fx.dust(b.x,b.y+.3,b.z,5);this.player.gain(9);const p=this.player;if(Math.random()<(p.hp<p.maxHp?(p.hp<=2?.6:.3):.05))this.drop(b.x,b.y+.4,b.z)}}
  bossDone(){this.audio.music('hush');this.ui.boss(null);this.st='cut';this.story.yield()}
  // ---- one tick
  update(rdt){const inp=this.input;let dt=Math.min(rdt,1/20);
    for(const t of[...this.timers]){if(!this.timers.includes(t))continue;t[0]-=rdt;if(t[0]<=0){this.timers.splice(this.timers.indexOf(t),1);t[1]()}}
    this.fade=damp(this.fade,this.fadeTo,this.fadeK,rdt);if(Math.abs(this.fade-this.fadeTo)<.004)this.fade=this.fadeTo;
    if(this.st==='pause'){inp.end();this.audio.update(rdt,this);return}
    if(this.st==='dead'&&this.canRetry&&(inp.hit('jump')||inp.hit('ok')||inp.hit('use')||inp.hit('atk')))this.retry();
    if(this.stopT>0){this.stopT-=rdt;dt*=.04}else if(this.slowT>0){this.slowT-=rdt;dt*=this.slowK}
    if(this.level){if(this.st==='play')this.save.time+=rdt;
      this.logic(dt,rdt);const pl=this.player;pl.update(dt,inp);
      for(const e of this.enemies)if(!e.dead)e.update(dt);this.enemies=this.enemies.filter(e=>!e.dead);if(this.boss)this.boss.update(dt);
      this.things(dt)}
    this.story.update(rdt,dt);this.camera(rdt);this.world.update(dt,this.focus||this.player.p);
    const u=this.world.post.u;this.hurtFx=damp(this.hurtFx,0,4,rdt);u.uHurt.value=this.hurtFx;u.uLow.value=damp(u.uLow.value,this.st==='play'&&this.player.hp===1?1:0,3,rdt);u.uFade.value=this.fade;
    this.ui.update(rdt);this.audio.update(rdt,this);inp.end()}
  render(){this.world.render()}
  logic(dt,rdt){const L=this.level,p=this.player.p,pl=this.player,s=this.save,play=this.st==='play';if(this.st==='menu')return;
    // lamps wake as he walks by: his fire is catching
    for(const l of L.lights)if(l.wake&&!l.want&&Math.hypot(l.x-p.x,l.z-p.z)<6.5&&this.flameOn!==false){l.want=1;this.sfx('lamp',l);this.fx.ember(l.x,l.y,l.z,8,.8,.08);this.fx.flash(l.x,l.y,l.z,1.6)}
    for(const o of this.shr)if(!o.lit&&play&&Math.hypot(o.x-p.x,o.z-p.z)<2.6&&Math.abs(o.y-p.y)<2){o.lit=1;o.f.visible=true;o.l.want=1;s.seen[this.key_('s'+o.i)]=1;s.shrine=o.i;pl.hp=pl.maxHp;this.ui.hp(1);this.sfx('shrine');this.fx.ember(o.x,o.y+1.4,o.z,40,2,.13);this.fx.flash(o.x,o.y+1.6,o.z,5);this.ui.toast('Fire kept');this.store()}
      else if(o.lit&&play&&Math.hypot(o.x-p.x,o.z-p.z)<2.2&&(pl.hp<pl.maxHp||s.shrine!==o.i)&&!this.fighting()){s.shrine=o.i;pl.hp=pl.maxHp;this.ui.hp(1);this.sfx('shrine');this.fx.ember(o.x,o.y+1.4,o.z,20,2,.12);this.store()}
    for(const o of this.shr)if(o.lit&&Math.random()<dt*5)this.fx.ember(o.x,o.y+1.7,o.z,1,.5,.07);
    // fights
    for(const e of this.enc)if(!e.done){if(!e.on&&play&&Math.hypot(e.x-p.x,e.z-p.z)<e.r){e.on=true;e.w=0;e.next=0}
      if(e.on){const alive=this.enemies.length;if(e.w<e.waves.length&&alive<=(e.w?(e.left||0):0)){e.next-=dt;if(e.next<=0){for(const[t,x,z,o]of e.waves[e.w])this.spawn(t,x,z,o);e.w++;e.next=.7;this.ui.once('fight')}}
        else if(e.w>=e.waves.length&&!alive){e.done=true;s.cleared.push(this.key_(e.id));this.sfx('clear');this.store();if(e.say)this.after(.9,()=>this.say(e.say,3.4));for(const g of this.gates)if(g.opens===e.id&&!g.open)this.openGate(g)}}}
    for(const g of this.gates)if(g.open&&g.k<1){g.k=Math.min(1,g.k+dt*.55);g.m.position.y=g.y-3.6*g.k;if(Math.random()<dt*24)this.fx.dust(g.x+(Math.random()-.5)*g.w,g.y+.1,g.z,2,undefined,1,.5)}
    for(const g of this.gold)if(g.m&&!g.has){g.m.rotation.y+=dt*1.7;g.m.position.y=g.y+Math.sin(U.uTime.value*2+g.i)*.09;if(Math.random()<dt*4)this.fx.spark(g.x,g.y,g.z,1,[1.6,1.1,.4],.8);if(play&&Math.hypot(g.x-p.x,g.z-p.z)<1&&Math.abs(g.y-.6-p.y)<1.5){g.has=true;g.m.visible=false;g.l.want=0;s.gold.push(this.key_(g.i));const n=s.gold.length;this.sfx('gold');this.fx.spark(g.x,g.y,g.z,40,[2.4,1.7,.6],6);this.fx.flash(g.x,g.y,g.z,4,[2,1.4,.5],.25);this.refresh();this.ui.hp(1);this.ui.gold(n);if(n%3===0){this.slow(.4,.5);this.say('Gold in the cracks. He can take more now.',3.6)}else if(n===1)this.say('Gold. Three pieces mend a crack.',3.4);this.store()}}
    // things to use
    let use=null;const near=(x,z,r=2)=>Math.hypot(x-p.x,z-p.z)<r;
    if(play){for(const v of this.valves)if(!v.done&&near(v.x,v.z)&&Math.abs(v.y-p.y)<2&&!this.fighting())use={t:'Turn the wheel',f:()=>this.valve(v)};const k=this.D.kiln;if(k&&!this.kilnLit&&near(k.x,k.z+1.2,2.9)){const e=this.enc.filter(q=>q.kiln);if(e.every(q=>q.done))use={t:'Give him fire'.replace('him','it'),f:()=>this.lightKiln()}}if(this.useX&&near(this.useX.x,this.useX.z,this.useX.r||2.6))use=this.useX}
    this.useT=use;if(use&&this.input.hit('use')){this.useT=null;use.f()}
    if(this.kilnLit){for(const f of this.kf)f.visible=true;const w=U.uKiln.value;w.w=Math.min(260,w.w+dt*(8+w.w*.28));const k=this.D.kiln;if(Math.random()<dt*50)this.fx.ember(k.x+(Math.random()-.5)*1.4,k.y+.6,k.z+.4,1,1.6,.13)}
    if(this.boss&&play&&!this.bossOn&&near(this.boss.cx,this.boss.cz,this.boss.R-2.5)){this.bossOn=true;this.story.bossIntro()}
    this.combat=damp(this.combat||0,this.fighting()?1:0,1.2,dt);this.audio.combat(this.combat);
    this.D.tick?.(this,dt)}
  fighting(){return this.enemies.length>0||(this.bossOn&&this.boss&&!this.boss.dead)}
  openGate(g){g.open=true;g.c.on=false;this.sfx('gate',g);this.shake(.25)}
  valve(v){v.done=true;this.save.valves.push(this.key_(v.i));this.sfx('valve');const pl=this.player;pl.ctrl=false;pl.v.set(0,0,0);pl.yaw=Math.atan2(v.w.position.x-pl.p.x,v.w.position.z-pl.p.z);pl.poseFn=(R,T)=>{R.set('armL',-1.5,0,-.1);R.set('armR',-1.5+Math.sin(T*9)*.3,0,.1);R.set('chest',.2,Math.sin(T*9)*.2)};v.turn=1.5;v.l.color.set('#60ffd0');this.world.halosRebuild();this.after(1.5,()=>{pl.poseFn=null;pl.ctrl=true;const left=this.valves.filter(q=>!q.done).length;if(left)this.say('Something under the town begins to drain.',3.4);else{this.story.drain()}this.store()})}
  lightKiln(){this.story.kiln()}
  things(dt){const L=this.level,p=this.player.p,pl=this.player;
    for(const v of this.valves)if(v.turn>0){v.turn-=dt;v.w.rotation.z+=dt*7}
    for(const c of this.crumbs){if(c.st===0){if(!pl.air&&Math.hypot(p.x-c.x,p.z-c.z)<1.2&&Math.abs(p.y-c.y)<.2){c.st=1;c.t=0;this.sfx('crack',c)}}else if(c.st===1){c.t+=dt;c.m.position.x=c.x+Math.sin(c.t*60)*.03;if(c.t>.85){c.st=2;c.t=0;c.c.on=false;this.fx.shards(c.x,c.y,c.z,8,[.5,.25,.15],2);this.sfx('pot',c)}}else if(c.st===2){c.t+=dt;c.m.position.y-=dt*(3+c.t*14);if(c.t>.4&&!c.sp&&c.m.position.y<L.water){c.sp=1;this.fx.splash(c.x,c.z,12)}if(c.t>3.4){c.st=3;c.t=0;c.sp=0;c.m.position.x=c.x}}else{c.t+=dt;const q=smooth(0,.8,c.t);c.m.position.y=c.y-6*(1-q);if(q>=1){c.st=0;c.c.on=true}}}
    for(const s of[...this.shots]){s.life-=dt;let dead=s.life<=0;if(s.tg&&!s.tg.dead){const t=s.tg,d=new V(t.x-s.x,(t.cy??t.y+.5)-s.y,t.z-s.z).normalize().multiplyScalar(18);const k=1-Math.exp(-9*dt);s.vx+=(d.x-s.vx)*k;s.vy+=(d.y-s.vy)*k;s.vz+=(d.z-s.vz)*k}
      s.vy-=(s.grav||0)*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;s.m.position.set(s.x,s.y-(s.mine?.35:0),s.z);if(s.kind==='pot'){s.m.rotation.x+=dt*6;s.m.rotation.z+=dt*4}
      if(s.mine){this.fx.ember(s.x,s.y,s.z,1,.5,.16);const T=this.boss?[...this.targets(),...this.boss.far()]:this.targets();for(const e of T)if(Math.hypot(e.x-s.x,e.z-s.z)<e.r+.35&&Math.abs((e.cy??e.y+.5)-s.y)<(e.tall||1.8)*.75){const l=Math.hypot(s.vx,s.vz)||1;e.hurt(s.dmg,s.vx/l,s.vz/l,6,'fire');dead=true;break}
        if(!dead&&L.ground(s.x,s.z,s.y+.3,.3)>s.y-.1)dead=true;for(const b of this.breaks)if(!b.gone&&Math.hypot(b.x-s.x,b.z-s.z)<.7){this.breakAt(s.x,s.z,.8);dead=true}
        if(dead){this.fx.flash(s.x,s.y,s.z,3,[2.4,1.2,.4],.14);this.fx.ember(s.x,s.y,s.z,22,3.5,.13);this.sfx('emberhit',s)}}
      else{const g=L.ground(s.x,s.z,s.y+.4,.4);if(s.y<=Math.max(g,L.water)+.1)dead=true;if(!dead&&Math.hypot(s.x-p.x,s.z-p.z)<.6&&Math.abs(s.y-p.y-.6)<.8&&s.vy<0){dead=true}
        if(dead){const over=g>L.water-.3;if(s.kind==='gob'){this.fx.dust(s.x,s.y+.15,s.z,12,s.col,2.6,.4,.7);this.sfx('splat',s);if(over){const d=this.decal(s.x,s.z,1.25,3.6,s.rgb.map(v=>v*.8),g);d.pud=1;d.m.material.uniforms.pd.value=1}}else{this.fx.shards(s.x,s.y+.2,s.z,16,s.col,4);this.fx.dust(s.x,s.y+.2,s.z,10);this.sfx('pot',s);this.shake(.22);if(s.spawn)this.spawn('shard',s.x,s.z);else if(Math.random()<.22)this.drop(s.x,s.y+.4,s.z)}
          if(Math.hypot(s.x-p.x,s.z-p.z)<s.rad+.1&&Math.abs(p.y-s.y)<1.3)pl.hurt(1,s.x,s.z)}}
      if(dead){this.scene.remove(s.m);if(s.kind==='gob')s.m.material.dispose();this.shots.splice(this.shots.indexOf(s),1)}}
    for(const d of[...this.decals]){d.t+=dt;if(d.follow){const f=d.follow();d.m.position.x=f[0];d.m.position.z=f[1]}d.m.material.uniforms.q.value=d.t/d.dur;if(d.pud&&d.t<d.dur*.85&&Math.hypot(d.x-p.x,d.z-p.z)<d.r*.72&&!pl.air&&pl.st!=='dash')pl.hurt(1,d.x,d.z,{soft:1});if(d.t>=d.dur){this.scene.remove(d.m);d.m.material.dispose();this.decals.splice(this.decals.indexOf(d),1)}}
    for(const w of[...this.waves]){if(!w.m){w.m=new THREE.Mesh(P.memo('ring',()=>new THREE.TorusGeometry(1,.05,6,72).rotateX(Math.PI/2)),new THREE.MeshBasicMaterial({color:new THREE.Color(1.1,.42,.12),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));this.scene.add(w.m)}w.r+=w.sp*dt;const q=1-w.r/w.max;w.m.position.set(w.x,w.y+.22,w.z);w.m.scale.set(w.r,5*q+1,w.r);w.m.material.opacity=clamp(q*2.5);for(let i=0;i<Math.ceil(dt*140);i++){const a=Math.random()*6.283;this.fx.dust(w.x+Math.cos(a)*w.r,w.y+.1,w.z+Math.sin(a)*w.r,1,[.18,.17,.18],1.4,.55,.35)}
      const d=Math.hypot(p.x-w.x,p.z-w.z);if(!w.hit&&Math.abs(d-w.r)<.42&&p.y<w.y+.5&&d<w.max){w.hit=true;pl.hurt(1,w.x,w.z)}if(w.r>=w.max){this.scene.remove(w.m);w.m.material.dispose();this.waves.splice(this.waves.indexOf(w),1)}}
    for(const d of[...this.drops]){d.t+=dt;const m=d.m.position,dx=p.x-m.x,dz=p.z-m.z,l=Math.hypot(dx,dz);if(d.t>.5&&l<3.2&&pl.hp<pl.maxHp){d.vx+=dx/l*40*dt;d.vz+=dz/l*40*dt}d.vx*=Math.exp(-3*dt);d.vz*=Math.exp(-3*dt);d.vy-=16*dt;m.x+=d.vx*dt;m.y+=d.vy*dt;m.z+=d.vz*dt;const g=Math.max(L.ground(m.x,m.z,m.y+.5,.5),L.water-.05)+.16;if(m.y<g){m.y=g;d.vy=d.vy<-1?-d.vy*.4:0}d.m.rotation.y+=dt*2;const s=1+Math.sin(U.uTime.value*6)*.08;d.m.scale.setScalar(s);if(Math.random()<dt*3)this.fx.spark(m.x,m.y,m.z,1,[.9,.8,.6],.6);
      if(d.t>.35&&l<.8&&pl.hp<pl.maxHp&&!pl.dead){pl.hp++;this.ui.hp(1);this.sfx('heal');this.fx.spark(p.x,p.y+.7,p.z,14,[1.4,1.2,.8],3);this.scene.remove(d.m);this.drops.splice(this.drops.indexOf(d),1)}else if(d.t>30){this.scene.remove(d.m);this.drops.splice(this.drops.indexOf(d),1)}}}
  // ---- camera
  camera(dt){const c=this.world.cam,inp=this.input,pl=this.player;this.shk=damp(this.shk,0,5.5,dt);const T=performance.now()*.001,s=this.shk*this.shk*.5+this.shk*.05,n=k=>Math.sin(T*47+k*13)*.6+Math.sin(T*83+k*7)*.4;this.fov=damp(this.fov,0,7,dt);
    if(this.shot){const q=this.shot;q.t+=dt;const k=q.e?q.e(clamp(q.t/q.d)):smooth(0,1,q.t/q.d);const A=q.a,B=q.b||q.a;c.position.set(lerp(A[0],B[0],k),lerp(A[1],B[1],k),lerp(A[2],B[2],k));this.camT.set(lerp(A[3],B[3],k),lerp(A[4],B[4],k),lerp(A[5],B[5],k));c.position.x+=n(1)*s*.6;c.position.y+=n(2)*s*.6;c.lookAt(this.camT);const f=q.f?lerp(q.f[0],q.f[1],k):50;if(Math.abs(c.fov-f)>.01){c.fov=f;c.updateProjectionMatrix()}this.focus=this.camT;this.camSnap=true;return}
    this.focus=null;if(this.st==='menu')return;
    const m=.0023*this.set.mouse,play=this.st==='play';if(play){this.camYaw-=inp.mx*m;this.camPitch=clamp(this.camPitch+inp.my*m*(this.set.invert?-1:1),-.35,1.15);this.camYaw-=((inp.k.cr?1:0)-(inp.k.cl?1:0))*dt*2.4;this.camZoom=clamp((this.camZoom||1)+inp.wheel*.06,.75,1.3)}
    if(play&&inp.hit('lock')){if(this.lock)this.lock=null;else this.lock=pl.findTarget(16,this.camYaw+Math.PI,1.3)||pl.findTarget(16,this.camYaw+Math.PI,3.2)||(this.boss&&this.bossOn?this.boss.tC:null);this.sfx('ui')}
    const L=this.lock;if(L){const d=Math.hypot(L.x-pl.p.x,L.z-pl.p.z);if(L.dead||L.ghost&&!L.boss||d>24)this.lock=null;else{const y=Math.atan2(L.x-pl.p.x,L.z-pl.p.z)+Math.PI;if(d>1)this.camYaw+=angDiff(this.camYaw,y)*(1-Math.exp(-5*dt));this.camPitch=damp(this.camPitch,.26,2,dt)}}
    const big=this.boss&&this.bossOn,D=(big?8.8:this.combat>.5?6.1:5.3)*(this.camZoom||1);this.camD=damp(this.camD,D,3,dt);
    const tg=new V(pl.p.x,pl.p.y+(big?1.9:1.2),pl.p.z);if(big&&!this.lock){tg.x=lerp(tg.x,this.boss.cx,.12);tg.z=lerp(tg.z,this.boss.cz-3,.12)}
    if(this.camSnap){this.camP.copy(tg);this.camHit=1}this.camP.x=damp(this.camP.x,tg.x,13,dt);this.camP.z=damp(this.camP.z,tg.z,13,dt);this.camP.y=damp(this.camP.y,tg.y,pl.air?5:9,dt);
    const cp=Math.cos(this.camPitch),dx=Math.sin(this.camYaw)*cp,dy=Math.sin(this.camPitch),dz=Math.cos(this.camYaw)*cp;let hit=1;const st=20;for(let i=3;i<=st;i++){const k=i/st*this.camD;if(this.level.blocked(this.camP.x+dx*k,this.camP.y+dy*k,this.camP.z+dz*k,.28)){hit=Math.max(.16,(i-1.4)/st);break}}
    this.camHit=hit<this.camHit?damp(this.camHit,hit,26,dt):damp(this.camHit,hit,3.2,dt);if(this.camSnap){this.camHit=hit;this.camSnap=false}const d=this.camD*this.camHit;
    c.position.set(this.camP.x+dx*d,Math.max(this.camP.y+dy*d,this.level.water+.35,this.level.hAt(this.camP.x+dx*d,this.camP.z+dz*d)+.25),this.camP.z+dz*d);c.position.x+=n(1)*s;c.position.y+=n(2)*s;c.position.z+=n(3)*s;this.camT.set(this.camP.x-dx*2,this.camP.y-dy*2+.1,this.camP.z-dz*2);c.lookAt(this.camT);c.rotateZ(n(4)*s*.05);
    const sp=Math.hypot(pl.v.x,pl.v.z),f=(big?56:53)+clamp(sp-5.6,0,8)*.8-this.fov*1.6;c.fov=damp(c.fov,f,9,dt);c.updateProjectionMatrix()}
}
