// The four places: shape of the ground, what stands on it, who waits there.
import {P,houses,cables,lampsAlong,lamp,clutter,walk,dirToPath} from './dress.js';
import {rng,lerp,noise} from './noise.js';
import * as THREE from 'three';
const {C}=P;const PI=Math.PI;
const base={top:'#050d2a',mid:'#12305f',low:'#3d6d92',moon:'#eaf1ff',moonS:.105,moonDir:[-.42,.36,-.83],cloud:.5,cloudC:'#1d3a66',stars:1,fogA:'#10294f',fogB:'#4a7ba5',fogD:.0125,mist:.5,rim:'#6fa8ff',caus:'#2f7fa8',pave:'#5e5c6a',pave2:'#6e5a56',mud:'#3a302b',paveT:'cobble',paveS:.34,paveG:.0,deep:'#020d1c',shal:'#15505e',hemi:'#6f9cf0',hemiG:'#2c2236',hemiI:.6,moonL:'#b9d0ff',moonI:2.1,sh:[.86,.98,1.2],hi:[1.07,1,.9],sat:1.12,exp:1.15,mote:'#86b6ff',moteA:.7,foam:.6,self:0,chop:1,bloom:.5,env:.6,moteU:.12};
export const PAL={row:base,
  works:{...base,top:'#0b0a2c',mid:'#25306a',low:'#3f7f96',moon:'#d8fff0',moonS:.07,moonDir:[.5,.5,-.7],cloud:.7,cloudC:'#2c3f74',stars:.8,fogA:'#1a2f58',fogB:'#5aa8a4',fogD:.015,mist:.8,rim:'#62ffd8',caus:'#2fd0b0',pave:'#3f7476',pave2:'#a89a88',mud:'#38343c',paveT:'hex',paveS:.27,paveG:.95,deep:'#02302e',shal:'#19a08c',hemi:'#6fb4c8',hemiG:'#3a1c48',hemiI:.62,moonL:'#e2e4ff',moonI:1.9,sh:[.84,1.06,1.12],hi:[1.08,.99,.95],sat:1.18,exp:1.12,mote:'#7affdc',moteA:1.1,self:.5,moteU:.35,window:'#ffb04a',warm:'#ff70c0',bloom:.6},
  pits:{...base,top:'#0f0a1c',mid:'#3a1c30',low:'#8e4a3a',moon:'#ffd9bc',moonS:.15,moonDir:[.3,.26,-.92],cloud:.9,cloudC:'#3a2030',stars:.2,fogA:'#38202c',fogB:'#b06a48',fogD:.0135,mist:.6,rim:'#ffb08a',caus:'#6a3420',pave:'#86543f',pave2:'#9a6a4c',mud:'#5c342a',paveT:'crack',paveS:.2,paveG:.0,deep:'#1a0a0c',shal:'#6c3a28',hemi:'#9a86b4',hemiG:'#34191c',hemiI:.62,moonL:'#ffdcc4',moonI:1.9,sh:[.96,.94,1.12],hi:[1.07,1,.92],sat:1.0,exp:1.12,mote:'#ff9a5a',moteA:.6,rain:1,moteU:.4,foam:.35},
  gate:{...base,top:'#04060f',mid:'#17202e',low:'#55687a',moon:'#f4f7ff',moonS:.2,moonDir:[-.10,.40,-.91],cloud:.85,cloudC:'#1c2632',stars:.6,fogA:'#141f2e',fogB:'#7f95a8',fogD:.0095,mist:.4,rim:'#a8c4e8',caus:'#2a4a66',pave:'#5a6068',pave2:'#6a625e',mud:'#333436',paveT:'flag',paveS:.13,deep:'#02070d',shal:'#1c3c4a',hemi:'#8296b8',hemiG:'#241c22',hemiI:.62,moonL:'#dce8ff',moonI:2.4,sh:[.9,.98,1.12],hi:[1.05,1,.93],sat:.95,exp:1.15,mote:'#c8dcff',moteA:.4,chop:1.7},
  dawn:{...base,top:'#3f5f9a',mid:'#e08a7a',low:'#ffcf8a',moon:'#fff0c8',moonS:.075,moonDir:[-.10,.16,-.98],cloud:.75,cloudC:'#e58a78',stars:0,fogA:'#c98a86',fogB:'#ffd49a',fogD:.0075,mist:.35,rim:'#ffc890',caus:'#c08860',pave:'#7a7078',pave2:'#8a746a',mud:'#6a5448',deep:'#24465c',shal:'#6a9aa0',hemi:'#ffc4b0',hemiG:'#5a4460',hemiI:1.25,moonL:'#ffc890',moonI:3.0,sh:[1.0,.96,1.08],hi:[1.06,1,.92],sat:1.08,exp:1.05,mote:'#ffe0a0',moteA:.5}};

export const PLACES={
 1:{name:'The Row',pal:PAL.row,x0:-62,z0:-172,w:112,d:196,water:0,
  build(l){
    l.island(0,2,1,6.5);l.path([[0,-2,1,2.6],[3,-19,.9,2.4],[8,-30,1,3]]);l.island(8,-32,1,7.4);
    l.path([[8,-32,1,3],[3,-39,.9,2]]);l.path([[-10,-54,.9,2.2],[-19,-66,1.1,2.6],[-20,-78,1.2,4]]);l.island(-20,-80,1.2,10.5);l.path([[-14,-82,1.2,2.6],[-7,-85,1.2,2.4]]);
    l.path([[8,-93,1.2,2.4],[17,-103,1.3,2.8],[15,-117,1.4,3]]);l.island(16,-109,1.35,5.8);l.path([[15,-117,1.4,3],[3,-130,1.6,3.4]]);l.island(0,-137,1.7,12);
    l.island(-38,-74,1,2.6);l.island(24,-36,.9,2.4);l.island(31,-112,1,2.4);l.buildTerrain();
    walk(l,3.2,-38.5,.2,-43.5,1,2.2,1);walk(l,-1.2,-45.4,-4.2,-49.4,1,2.2,2);walk(l,-5.8,-50.8,-10,-54.5,1,2.2,3);
    walk(l,-7.6,-84.6,-3,-87,1.2,2.6,4,2.5);walk(l,-3,-87,2.6,-90,2.5,2.6,5,2.5);walk(l,2.6,-90,8.2,-93,2.5,2.6,6,1.2);
    for(const[x,z]of[[-31.6,-78.4],[-34.2,-76.4]]){l.add(P.pot('crock',3),x,-.1,z,x,1.75);l.cyl(x,z,.98,-9,1.4,{see:1})}
    walk(l,14.6,-34,18.4,-35,1,1.6,7);walk(l,20,-35.4,22.4,-36,1,1.6,8);walk(l,20.6,-110,28.8,-111.6,1.3,1.7,9,1.05);
    workshop(l);l.add(P.bottleKiln(),0,1.7,-149);l.cyl(0,-149,4.35,-9,16);
    houses(l,{seed:4,front:46,back:58,avoid:[[0,5,9],[0,-149,11],[0,-137,14.5],[-38,-74,5],[24,-36,5],[31,-112,5],[-33,-77,4],[20,-35,4],[25,-111,5],[-1,-46,5],[0,-88,6],[-40,-26,13],[-41,-18,8]]});
    cables(l,2,13);lampsAlong(l,12);
    clutter(l,{seed:3,avoid:[[0,-136,5],[0,1,3.4],[-14,-82,3],[0,-143,3],[-40,-26,8],[6.5,-28,1.8],[-17.6,-69,1.8],[14.2,-104.5,1.8],[8,-32,3]]});
    [[-4,-44,.6],[4,-49,2],[-30,-86,1],[12,-88,2.4],[-7,-10,.9],[21,-124,1.9],[8,-14,-.6],[-14,-120,.4]].forEach(([x,z,a],i)=>l.add(P.boat(i),x,-.12,z,a,1.15,.03,(i%3-1)*.06))},
  setup(l){return{music:1,spawn:{x:0,z:-1,yaw:PI},shrines:[[6.5,-27.6],[-17.6,-69,-1.6,-1.2],[14.2,-104.5,1.4,-1.2]],
    enc:[{id:'a',x:3,z:-16,r:6,waves:[[['shard',5.4,-24]]]},{id:'b',x:8,z:-32,r:6.4,waves:[[['shard',9,-36,{water:1}],['shard',12.4,-32]]]},
      {id:'m',x:-20,z:-80,r:8.6,waves:[[['shard',-24,-86],['shard',-16,-87]],[['shard',-14.5,-77],['shard',-25,-75],['shard',-21,-88]]]},
      {id:'c',x:16,z:-109,r:6.4,waves:[[['shard',18.6,-113,{s:1.75}],['shard',13,-113]]]},
      {id:'k',x:0,z:-136,r:9.6,kiln:1,waves:[[['shard',-6,-139],['shard',6,-139],['shard',-4,-132]],[['shard',0,-141,{s:1.9,v:1}],['shard',-7,-136],['shard',7,-135]]],say:'The kiln is cold.'}],
    gates:[{x:-11.9,z:-83.0,ry:PI/2-.42,w:5.2,opens:'m'}],gold:[[-38,-74],[24.6,-36],[31.4,-112]],kiln:{x:0,y:1.75,z:-144.6,h:15,sx:11}}}},
 2:{name:'The Glazeworks',pal:PAL.works,x0:-66,z0:-154,w:132,d:178,water:0,
  build(l){
    l.island(0,2,1,5.5);l.path([[0,0,1,2.6],[-2,-14,1,2.6],[-1,-24,1.1,3]]);l.island(-2,-19,1.05,5.6);l.path([[-1,-24,1.1,3],[0,-36,1.2,3]]);l.island(0,-46,1.2,13.2);
    l.island(-36,-55,1.1,8);l.island(-35,-36,1,2.3);l.island(43,-60,1.1,8);l.island(33,-31,1,2.6);
    l.path([[0,-57,1.15,3],[0,-63,-.9,2.8],[3,-72,-.95,2.6],[0,-81,-.95,2.6],[0,-87,1,3]],{pave:.6});l.path([[3,-72,-.95,2],[13,-74,-.95,2.6]],{pave:.5});
    l.island(0,-92,1.1,8.2);l.path([[0,-96,1.1,3],[1,-106,1.2,3]]);l.island(0,-117,1.3,12);l.buildTerrain();
    walk(l,11.5,-46,19,-46,1.2,2.4,11,3.0);walk(l,19,-46,26.6,-49,3.0,2.4,12);walk(l,28.4,-50,34,-53,3.0,2.2,13);walk(l,34,-53,39.4,-56.4,3.0,2.2,14,1.1);walk(l,23,-46.6,26.6,-39.2,3.0,1.6,15);
    l.add(P.vat(C.teal),-5.6,1.2,-49,0,1.15);l.cyl(-5.6,-49,2.6,-9,3.8,{see:1});l.add(P.vat(C.plum),1.8,1.2,-52.4,2,1.05);l.cyl(1.8,-52.4,2.4,-9,3.6,{see:1});l.add(P.vat(C.cobalt),6.6,1.2,-46.6,1,.9);l.cyl(6.6,-46.6,2.1,-9,3.2,{see:1});
    for(const[x,z,c]of[[-5.6,-49,'#30ffd8'],[1.8,-52.4,'#d060ff'],[6.6,-46.6,'#5a80ff']])l.light(x,4.4,z,c,13,11,{halo:3});
    l.add(P.domeKiln(),0,1.3,-131);l.cyl(0,-131,4.9,-9,12);
    const r=rng(21),cols=[C.celadon,C.teal,C.plum,C.jade,C.cobalt,C.copper],D=[];for(let i=0,n=0;i<6000&&n<92;i++){const x=l.x0-8+r()*(l.w+16),z=l.z0-6+r()*(l.d+10),d=l.sd(Math.min(Math.max(x,l.x0+1),l.x0+l.w-1),Math.min(Math.max(z,l.z0+1),l.z0+l.d-1));if(d<1.6||(d<2.6&&r()<.6)||D.some(q=>Math.hypot(q[0]-x,q[1]-z)<3.6)||Math.hypot(x,z+131)<9||[[-20,-50,9],[28,-48,10],[25,-41,5],[-35,-43,8],[36,-54,6],[22,-41,5]].some(a=>Math.hypot(a[0]-x,a[1]-z)<a[2]))continue;D.push([x,z]);l.add(P.drip(1+Math.floor(r()*9),cols[Math.floor(r()*6)]),x,Math.max(l.hAt(x,z),-.8)-.2,z,r()*6,.8+r()*r()*1.5,(r()-.5)*.12,(r()-.5)*.12);n++;if(n%6===0)l.light(x,.8,z,['#30ffd8','#ff60c0','#5a80ff'][n%3],5,9,{halo:3.4})}
    for(let i=0;i<9;i++){const a=i*.7+.2,x=Math.cos(a)*(34+i*3),z=-70+Math.sin(a)*(52+i%3*8);if(l.sd(Math.min(Math.max(x,l.x0+1),l.x0+l.w-1),Math.min(Math.max(z,l.z0+1),l.z0+l.d-1))>9)l.add(P.vat(cols[i%6]),x,-1.6,z,a,1.8)}
    houses(l,{seed:14,front:9,back:20,styles:9,roof:[[C.celadon,C.teal],[C.plum,'#372044'],[C.teal,C.jade]],avoid:[[0,5,7],[0,-131,12],[0,-117,14.5],[-20,-50,10],[28,-48,12],[25,-41,6],[-35,-43,9],[33,-31,7],[-35,-36,6],[0,-72,16],[36,-54,7],[22,-41,6]]});
    cables(l,8,5,['bowl','cup','l','bowl']);
    for(const[x,z,a]of[[-5.4,-21,PI/2],[2.4,-28,PI/2-.2],[-10,-41,.7],[10,-39.5,-.7],[-41,-51,.9],[48,-57,-1],[-6,-96,.8],[-9.6,-113,PI/2],[9.6,-113,PI/2],[6.5,-88.5,-.7]]){const y=l.hAt(x,z);l.add(P.rack(1+Math.abs(x|0)%6),x,y,z,a);l.box(x,z,1.75,.2,a,-9,y+3.2,{see:1})}
    lampsAlong(l,13,4);clutter(l,{seed:9,n:42,reeds:60,lilies:55,breakables:24,kinds:['bowl','bottle','amphora','cup','jar','moon'],avoid:[[0,-116,5],[0,1,3],[0,-126,3],[-4,-36.5,2],[-4,-88,2],[0,-58,3.4],[-36,-55,3],[43,-60,3],[11,-46,3],[-11,-48,3],[-29,-52.6,2.4],[39,-56.6,2.6],[0,-85,3]]})},
  setup(l){return{music:2,water:0,drained:-1.85,spawn:{x:0,z:1,yaw:PI},shrines:[[-4,-36.4,1.4,-1],[-4,-88,1.5,-.9]],
    enc:[{id:'a',x:-2,z:-17,r:6.6,waves:[[['drip',-2.6,-23,{v:0}]]]},{id:'w',x:-36,z:-55,r:7.2,waves:[[['drip',-40,-59],['drip',-40,-51]]]},{id:'e',x:43,z:-60,r:7.2,waves:[[['drip',47,-63],['drip',46,-56]]]},
      {id:'d',x:0,z:-92,r:7,waves:[[['drip',-4,-96],['drip',5,-94]],[['drip',0,-96,{s:1.5,v:2}]]]},
      {id:'k',x:0,z:-116,r:9.6,kiln:1,waves:[[['drip',-6,-119],['drip',6,-119],['drip',0,-122]],[['drip',0,-121,{s:1.6,v:1}],['drip',-7,-114],['drip',7,-114]]]}],
    lids:[[-14.8,.9,-49],[-17.6,.9,-50.8],[-20.2,1.0,-49.6,1.05],[-22.8,.9,-51.4],[-25.6,.9,-50.6,1.1],[-34.6,.9,-45.2,1.05],[-33.6,.95,-42.4,1],[-34.8,.95,-39.9,1.05],[28.6,2.4,-37,1.1,1],[31,1.7,-34.8,1.1,1]],
    valves:[[-40.4,-55.4,PI/2],[47.4,-60.4,-PI/2]],drainCam:[[-6,6.5,-47,1,0,-70],[5,3.2,-53,1,-.8,-74]],gold:[[-35,-36],[33.4,-30.6],[13.4,-74,-.95]],kiln:{x:0,y:1.35,z:-126.1,h:9,sx:10}}}},
 3:{name:'The Clay Pits',pal:PAL.pits,x0:-64,z0:-182,w:128,d:204,water:0,
  build(l){l.rockC='#8a4632';
    l.island(0,1,1,5.5,{rough:.16});l.path([[0,-3,1,2.6],[-8,-20,2,2.8]],{bank:2});l.island(-10,-26,2,7.6,{bank:2});l.path([[-10,-32,2,2.8],[-4,-44,3.6,2.8]],{bank:2});l.island(-2,-47,3.6,3.6,{bank:2});
    l.island(19,-60,4,8.6,{bank:2.4});l.path([[21,-66,4,2.8],[25,-78,5.5,2.6],[16,-91,6.5,3]],{bank:2.2});l.island(-7,-98,6.6,8,{bank:2.4});l.path([[-10,-104,6.6,2.8],[-13,-116,8,2.8],[-2,-127,9,3.2]],{bank:2.4});l.island(0,-133,9,12.2,{bank:3});l.path([[0,-146,9,4],[0,-170,15.5,3.6]],{bank:3,pave:0});
    l.island(-28,-20,1.6,2.6);l.island(40,-60,4,2.8,{bank:2});l.island(7.2,-113,7.6,2.6,{bank:2});
    // spoil heaps and terraces out in the slip
    const r=rng(31);for(let i=0;i<34;i++){const x=l.x0+6+r()*(l.w-12),z=l.z0+6+r()*(l.d-12);let d=99;for(const p of l.paths.slice(0,24))d=Math.min(d,Math.hypot(p.a[0]-x,p.a[1]-z)-p.a[3],Math.hypot((p.a[0]+p.b[0])/2-x,(p.a[1]+p.b[1])/2-z)-p.a[3],Math.hypot(p.b[0]-x,p.b[1]-z)-p.b[3]);if(d<13)continue;const h=2+r()*9;for(let k=0;k<3;k++)l.island(x+k*1.2,z+k,h*(k+1)/3,(7-2*k)*(.6+r()*.5),{pave:.1,bank:1.4,rough:.3})}
    l.buildTerrain();
    walk(l,13.6,-92.4,.6,-96.4,6.5,2,21);walk(l,-10.2,-111,-2.4,-112.2,7.4,1.7,22);
    for(const[x,z]of[[-15.4,-20.6],[-19.6,-20.4],[-23.4,-19.4]]){l.add(P.rock(3,'#8a4632'),x,.6,z,x,[1.25,1.0,1.25]);l.cyl(x,z,1.1,-9,1.55,{see:1})}
    l.add(P.dragonKiln(),0,9,-148.6);for(let i=0;i<6;i++)l.box(0,-148.6-i*3,3.8-.27*i,2.4,0,-9,14+i*1.1);
    l.add(P.giantHead(),40,-3,-82,-1.25,3.0,.05,.12);l.add(P.giantHead(),-34,-4,-52,1.35,2.7,-.12,-.22);l.add(P.giantHand(),-22,-2.5,-78,.9,2.4,.05,-.1);l.add(P.giantHand(),30,-2.4,-112,-1.0,2.7,-.05,.14);l.add(P.giantHead(),-40,-6,-122,1.2,3.8,.1,.1);l.add(P.giantHead(),18,-5,-24,-.9,2.0,.3,-.3);l.add(P.giantHand(),-30,-3,-2,.6,1.9,0,.2);l.add(P.giantHead(),46,-4,-150,-.9,4.0,.0,-.1);
    // scaffolds, moulds, wedges of cut clay
    const rr=rng(44);const put=(x,z)=>{const y=l.hAt(x,z);for(let k=0;k<1+rr()*2.4;k++)l.add(P.plaster(1+Math.floor(rr()*5)),x+(rr()-.5)*.2,y+k*.98,z+(rr()-.5)*.2,rr()*6,1);l.box(x,z,.75,.6,0,-9,y+1.9,{see:1})};
    for(const[x,z]of[[-16,-23],[-4.4,-29.5],[13,-55],[25.6,-57.4],[14.5,-65],[-13,-94],[-1.8,-103.4],[-9.6,-128],[9.8,-128.5],[-10.4,-138],[10.2,-138.2],[4,3.5]])put(x,z);
    for(let i=0;i<26;i++){const x=l.x0+8+rr()*(l.w-16),z=l.z0+8+rr()*(l.d-16),d=l.sd(x,z);if(d<.4||d>2.6)continue;const y=l.hAt(x,z);l.add(P.tube([[0,-3,0],[.2,2.5,0],[0,5+rr()*3,.2]],.12,{c:C.woodD,segs:6}),x,y,z,rr()*6)}
    lampsAlong(l,12,7);clutter(l,{seed:19,n:34,reeds:26,lilies:0,breakables:24,rocks:90,kinds:['crock','jar','amphora','moon'],avoid:[[0,-132,5],[0,1,3],[0,-142,3],[14,-57,2],[-11.6,-100.6,1.8],[-2,-49,3],[13,-92,3],[1,-96,3],[-10,-111,2.4],[12,-58,3]]})},
  setup(l){return{music:3,spawn:{x:0,z:0,yaw:PI},shrines:[[-5.4,-22,-1.2,-1.2],[14.2,-61.6,1.4,-.6],[-11.6,-100.4,1.6,.6]],
    enc:[{id:'a',x:-10,z:-26,r:6.4,waves:[[['mould',-11,-30.5]]]},{id:'b',x:19,z:-60,r:7.4,waves:[[['mould',23.5,-62],['mould',19,-66]]]},{id:'r',x:25,z:-79,r:5.5,waves:[[['mould',22,-84],['mould',25.4,-73,{water:0}]]]},{id:'c',x:-7,z:-98,r:7,waves:[[['mould',-11.5,-97],['mould',-7,-103]],[['mould',-10,-102,{s:1.5}]]]},
      {id:'k',x:0,z:-132,r:9.6,kiln:1,waves:[[['mould',-6,-136],['mould',6,-136]],[['mould',0,-138,{s:1.6}],['mould',-7,-130],['mould',7,-130]]]}],
    crumble:[[1.9,3.6,-50],[4.6,3.7,-51.6],[7.2,3.8,-53.4],[9.8,3.9,-55.2],[28.4,4,-59.6],[31.4,4,-59],[34.4,4,-60],[37,4,-60.4]],gold:[[-28,-20],[40.4,-60],[7.4,-113]],kiln:{x:0,y:9.05,z:-146.1,h:11,sx:13}}}},
 4:{name:'The Sea Gate',pal:PAL.gate,x0:-44,z0:-76,w:88,d:104,water:0,
  build(l){l.island(0,12,1.2,5);l.path([[0,10,1.2,2.8],[0,-4,1.3,3]]);l.path([[0,-16,1.3,11.4]],{bank:1.1,rough:.02});
    l.path([[-20,-34,-2.9,12],[20,-34,-2.9,12]],{bank:3,pave:0,rough:.3});l.buildTerrain();
    for(let i=0;i<22;i++){const a=i/22*PI*2+.14;if(Math.abs(Math.sin(a)-1)<.05||Math.sin(a)<-.55)continue;const x=Math.cos(a)*11.6,z=-16+Math.sin(a)*11.6;if(Math.abs(x)<3.2&&z>-8)continue;l.add(P.vessel([{y:-5,r:.66,c:C.umber},{y:.2,r:.55,c:C.grey,p:1},{y:.8,r:.42},{y:1.0,r:.55,c:C.tenmoku,g:.8},{y:1.15,r:.5,g:.9},{y:1.2,r:.001,g:.9}],{segs:14,steps:3}),x,1.0,z,i,.9);l.cyl(x,z,.45,-9,2.0,{see:1})}
    for(const s of[-1,1]){l.add(P.vessel([{y:-5,r:4.6,c:C.umber},{y:0,r:4.4,c:'#6f6a68',p:1},{y:9,r:3.7},{y:15,r:3.5,g:.1},{y:16,r:4.5,g:.7,c:C.cobalt},{y:17.6,r:4.3,g:.95},{y:18,r:3.4,g:.95},{y:24,r:.4,g:.95,c:'#16307a'},{y:25,r:.001,g:.95}],{segs:40,steps:4,disp:(t,i,q)=>q.y<16?.09*Math.sign(Math.sin(t*16+Math.floor(q.y)*1.57)):0}),s*14.5,0,-41);for(let k=0;k<3;k++)l.add(P.memo('sgw',()=>P.mouth(.5,.9)),s*14.5+(k-1)*2.2,7+k*2.4,-41+Math.sqrt(16-Math.min(15,((k-1)*2.2)**2))*1.0,(k-1)*.55)}
    l.add(P.tube([[-14,17,-41],[-6,19.4,-41],[0,20,-41],[6,19.4,-41],[14,17,-41]],1.1,{c:'#6f6a68',segs:12,p:1}));
    // sea wall both sides
    for(let i=0;i<9;i++)for(const s of[-1,1]){const x=s*(20.5+i*5.4);l.add(P.vessel([{y:-5,r:3.3,c:C.umber},{y:0,r:3.2,c:'#66605e',p:1},{y:6.5,r:2.9},{y:7.6,r:3.3,c:C.tenmoku,g:.6},{y:8.2,r:3.0,g:.9},{y:8.3,r:.001,g:.9}],{segs:20,steps:3,n:4}),x,-.3-(i%3)*.5,-41-Math.abs(i)*.7,i,1.05)}
    const r=rng(5);for(let i=0;i<14;i++){const a=r()*6.28,d=20+r()*20,x=Math.cos(a)*d,z=-8+Math.sin(a)*d*.7;if(z<-20||l.sd(x,z)<3)continue;l.add(P.boat(i%3),x,-.35,z,r()*6,1.2,r()*.3,.25+r()*.4)}
    houses(l,{seed:33,front:4,back:12,avoid:[[0,-20,20],[0,-34,24],[0,12,8]]});lampsAlong(l,7,2);clutter(l,{seed:6,n:14,reeds:20,lilies:0,breakables:10,rocks:26,avoid:[[0,-16,9.5],[0,10,2.4],[-3,4.6,1.5]]});
    for(const s of[-1,1])lamp(l,s*8.6,-8.2,s>0?1:2)},
  setup(l){const leaf=s=>{const g=P.memo('leaf',()=>{const L=[];for(let i=0;i<6;i++)L.push(P.xf(P.slab(1.75,17,.7,{c:i%2?C.wood:C.woodD,p:2,wob:.1}),.95+i*1.78,3.5,0));for(const y of[-2,3.5,9])L.push(P.tube([[0,y,.45],[5.4,y+.12,.55],[10.8,y,.45]],.34,{c:C.soot,segs:8}));L.push(P.tube(P.vessel?[[9.6,4.2,.6],[10.3,3.4,.9],[9.6,2.6,.6]]:[],.22,{c:C.copper,g:.8,segs:8}));return P.merge(L)});const m=new THREE.Mesh(g,l.mat);m.position.set(s*-10.9,0,-41);m.scale.x=s;m.castShadow=m.receiveShadow=true;l.group.add(m);return{m,s:s>0?1:-1}};
    const leaves=[leaf(1),leaf(-1)];const ch=new THREE.Mesh(chain(),l.mat);l.group.add(ch);
    return{music:'hush',leaves,chainM:ch,spawn:{x:0,z:12,yaw:PI},shrines:[[-3,4.6,2.6,.6]],kiln:null,gold:[],boss:{x:0,z:-29.5,y:-.6,cx:0,cz:-16,R:11,top:1.3,chain:{x:7.2,y:6.2,z:-33.5}},
     tick(G){const b=G.boss,on=b&&b.phase<3&&!b.dead;if(ch.visible&&!on)G.fx.shards(7,6,-34,20,[.2,.18,.18],5,2);ch.visible=!!on;if(on){const p=b.wx('L');ch.position.set(p.x,p.y,p.z);ch.lookAt(9.5,15.5,-38);const d=p.distanceTo(new THREE.Vector3(9.5,15.5,-38));ch.scale.set(1,1,d/10)}}}}}
};
function chain(){return P.memo('chain',()=>{const L=[];for(let i=0;i<12;i++){const pts=[...Array(10).keys()].map(k=>{const a=k/10*6.283;return[Math.cos(a)*.34,0,Math.sin(a)*.58]});L.push(P.xf(P.tube(pts,.13,{close:true,cap:false,c:C.soot,g:.3,segs:6}),0,0,.4+i*.84,0,0,i%2?PI/2:0))}return P.merge(L)})}
export function workshop(l){const y=1;for(const[x,z]of[[-3.4,.6],[3.4,.6],[-3.4,6],[3.4,6]]){l.add(P.tube([[0,-1,0],[.05,1.6,0],[0,3.4,0]],.17,{c:C.woodD,segs:8}),x,y,z);l.cyl(x,z,.22,-9,5,{see:1})}
  l.add(P.shopRoof(),0,y+3.3,3.3);l.add(P.shelf(1),-1.6,y,6.1,PI);l.add(P.shelf(2),1.5,y,6.1,PI);l.box(0,6.2,3.2,.45,0,-9,3.2,{see:1});
  l.add(P.wheel(),0,y,3.2);l.cyl(0,3.2,.62,-9,y+.75,{see:1});l.add(P.stool(),0,y,4.6);l.add(P.pot('crock',2),-2.7,y,4.9);l.add(P.pot('jar',5),2.7,y,4.6,1,1.1);l.add(P.pot('bowl',4),2.4,y,1.2);
  l.light(0,y+2.6,3.4,'#ff9440',9,9,{want:1,halo:1.6});l.add(P.lantern(true),0,y+2.4,3.4)}
