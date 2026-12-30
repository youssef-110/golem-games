// Scene, moon, sky, water, lamp pool: everything that surrounds a place.
import * as THREE from 'three';
import {U,initShared,clay} from './clay.js';
import {Water} from './water.js';
import {Sky} from './sky.js';
import {Post} from './post.js';
import {FX,Halos} from './fx.js';
import {Level} from './level.js';
import {damp,clamp,lerp} from './noise.js';
import {loft} from './shape.js';
const col=(u,h)=>u.value.set(h);
export class World{
  constructor(canvas){const r=this.r=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});this.px=1;r.setPixelRatio(1);r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFShadowMap;r.toneMapping=THREE.NoToneMapping;r.info.autoReset=false;
    this.scene=new THREE.Scene();this.cam=new THREE.PerspectiveCamera(50,16/9,.12,420);this.pave=initShared();
    this.water=new Water();this.sky=new Sky();this.scene.add(this.water.mesh,this.sky.mesh);
    this.hemi=new THREE.HemisphereLight('#8fb4ff','#2a2030',.6);this.moon=new THREE.DirectionalLight('#bcd2ff',2.4);const s=this.moon.shadow;this.moon.castShadow=true;s.mapSize.set(2048,2048);s.camera.near=1;s.camera.far=150;s.bias=-.0006;s.normalBias=.06;const e=30;s.camera.left=-e;s.camera.right=e;s.camera.top=e;s.camera.bottom=-e;s.radius=2.2;
    this.scene.add(this.hemi,this.moon,this.moon.target);
    this.pool=[...Array(6)].map(()=>{const l=new THREE.PointLight('#ff9a44',0,10,1.6);this.scene.add(l);return{l,src:null,k:0}});this.heroLight=new THREE.PointLight('#ff8a3a',0,7,1.7);this.scene.add(this.heroLight);
    this.fx=new FX(this.scene,this);this.fogMul=1;this.dawn=0;this.resize()}
  resize(){const w=innerWidth,h=innerHeight,px=(this.q||1)*Math.min(devicePixelRatio||1,Math.sqrt(1280*720*1.6/(w*h)));this.r.setPixelRatio(px);this.r.setSize(w,h,false);this.cam.aspect=w/h;this.cam.updateProjectionMatrix();const W=Math.floor(w*px),H=Math.floor(h*px);if(!this.post)this.post=new Post(this.r,this.scene,this.cam);else this.post.size(W,H);for(const p of[this.fx.add,this.fx.mix])p.mesh.material.uniforms.uH.value=H;if(this.halos)this.halos.mesh.material.uniforms.uH.value=H;this.H=H}
  // keeps 60 pictures a second: when the computer is busy the picture gets a little coarser, later it tries again
  pace(ms){if(ms>100)return;this.pa=(this.pa??16)*.98+ms*.02;this.pt=(this.pt||0)+ms;if(this.pt<2500)return;if(this.pa>18.2&&(this.q||1)>.7){this.q=Math.max(.7,(this.q||1)-.12);this.pt=0;this.pa=16;this.resize()}else if(this.pt>45000&&(this.q||1)<1){this.q=Math.min(1,this.q+.12);this.pt=0;this.pa=16;this.resize()}}
  palette(p){this.pal=p;const S=this.sky.u,W=this.water.u;col(S.uTop,p.top);col(S.uMid,p.mid);col(S.uLow,p.low);col(S.uMoonC,p.moon);S.uMoonS.value=p.moonS;S.uCloud.value=p.cloud;col(S.uCloudC,p.cloudC);S.uStars.value=p.stars;col(S.uWarmE,p.warm||'#ff9a50');
    U.uMoonDir.value.set(...p.moonDir).normalize();col(U.uFogA,p.fogA);col(U.uFogB,p.fogB);U.uFogD.value=p.fogD;U.uMist.value=p.mist;col(U.uRim,p.rim);col(U.uCaus,p.caus);col(U.uWarm,p.window||'#ff9a3c');col(U.uPaveC,p.pave);col(U.uPaveC2,p.pave2||p.pave);col(U.uFogC,p.low);col(U.uMud,p.mud);U.uPave.value=this.pave[p.paveT];U.uPaveS.value=p.paveS;U.uPaveG.value=p.paveG;
    col(W.uDeep,p.deep);col(W.uShal,p.shal);col(W.uGlint,p.moon);W.uFoam.value=p.foam??.6;W.uSelf.value=p.self||0;W.uChop.value=p.chop||1;
    this.hemi.color.set(p.hemi);this.hemi.groundColor.set(p.hemiG);this.hemi.intensity=p.hemiI;this.moon.color.set(p.moonL);this.moon.intensity=p.moonI;
    const g=this.post.u;g.uSh.value.set(...p.sh);g.uHi.value.set(...p.hi);g.uSat.value=p.sat;g.uExp.value=p.exp;this.post.bloom.strength=p.bloom??.5;
    this.fx.motes.material.uniforms.uC.value.set(p.mote);this.fx.motes.material.uniforms.uAmt.value=p.moteA??1;this.fx.motes.material.uniforms.uUp.value=p.moteU??.12;this.fx.rain.visible=!!p.rain;
    this.scene.environment=this.sky.env(this.r);this.scene.environmentIntensity=p.env??.6}
  load(def){if(this.level){this.scene.remove(this.level.group);this.level.dispose();this.scene.remove(this.halos.mesh);this.halos.g.dispose()}
    this.fx.add.clear();this.fx.mix.clear();for(const s of this.fx.sd)s.t=0;
    const l=this.level=new Level(def);def.build(l);l.finish();this.palette(def.pal);l.use();U.uKiln.value.set(0,0,0,-10);this.scene.add(l.group);this.halos=new Halos(l.lights);this.halos.mesh.material.uniforms.uH.value=this.H;this.scene.add(this.halos.mesh);for(const q of this.pool){q.src=null;q.k=0}return l}
  halosRebuild(){const old=this.halos;if(old){this.scene.remove(old.mesh);old.g.dispose();old.mesh.material.dispose()}this.halos=new Halos(this.level.lights);this.halos.mesh.material.uniforms.uH.value=this.H;this.scene.add(this.halos.mesh)}
  update(dt,focus){U.uTime.value+=dt;const t=U.uTime.value,L=this.level;if(!L)return;const K=U.uKiln.value;
    for(const l of L.lights){const want=l.wave?(Math.hypot(l.x-K.x,l.y-K.y,l.z-K.z)<K.w-3?1:0):(l.want??1);l.on=damp(l.on??want,want,3,dt)}
    this.halos.update(t);
    // the six lamps nearest to what we look at are real lights, the rest only glow
    const near=L.lights.filter(l=>l.on>.02).map(l=>[Math.hypot(l.x-focus.x,l.z-focus.z)-(l.pri||0),l]).sort((a,b)=>a[0]-b[0]).slice(0,6).filter(a=>a[0]<34).map(a=>a[1]);
    for(const q of this.pool)if(q.src&&!near.includes(q.src)){q.k-=dt*2.5;if(q.k<=0)q.src=null}
    for(const l of near)if(!this.pool.some(q=>q.src===l)){const f=this.pool.find(q=>!q.src);if(f){f.src=l;f.k=0;f.l.color.copy(l.color);f.l.distance=l.range;f.l.position.set(l.x,l.y,l.z)}}
    this.pool.forEach((q,i)=>{if(!q.src){q.l.intensity=0;return}if(near.includes(q.src))q.k=Math.min(1,q.k+dt*2.5);q.l.position.set(q.src.x,q.src.y,q.src.z);q.l.intensity=q.src.i*q.src.on*q.k*(.88+.12*Math.sin(t*9+i*5)*Math.sin(t*4.3+i))});
    const m=this.moon,d=U.uMoonDir.value,sn=60/2048;const fx=Math.round(focus.x/sn)*sn,fz=Math.round(focus.z/sn)*sn;m.target.position.set(fx,focus.y||0,fz);const ld=this.moonLight||d;m.position.set(fx+ld.x*70,(focus.y||0)+Math.max(ld.y,.42)*70,fz+ld.z*70);
    this.fx.update(dt,L);this.post.u.uT.value=t%50}
  render(){this.r.info.reset();this.sky.mesh.position.copy(this.cam.position);this.cam.updateMatrixWorld();this.fr=(this.fr||0)+1;if(!this.noReflect&&((this.q||1)>.8||this.fr%2))this.water.reflect(this.r,this.scene,this.cam);this.post.render()}
}
