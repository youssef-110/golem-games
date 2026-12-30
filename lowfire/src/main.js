import {Game} from './game.js';
const boot=()=>{const G=new Game(document.getElementById('view'));G.toMenu();window.G=G;
  let last=performance.now(),acc=0;const f=G.frames=[];
  const loop=now=>{requestAnimationFrame(loop);const dt=Math.max(0,Math.min(.1,(now-last)/1000));last=now;f.push(now);while(f.length&&now-f[0]>1000)f.shift();G.fps=f.length;if(G.manual){if(G.manual==='draw')G.render();return}G.world.pace(dt*1000);G.update(dt);G.render()};requestAnimationFrame(loop);
  addEventListener('resize',()=>G.world.resize());
  window.__game={
    state(){const p=G.player.p,en=G.enemies.filter(e=>!e.dead);return{scene:G.st==='cut'?'cutscene':G.st,place:G.place===4?'boss':G.place,hp:G.player.hp,maxHp:G.player.maxHp,x:p.x,y:p.y,z:p.z,kilnsLit:G.save.kilns,enemiesAlive:en.length,bossHp:G.boss?Math.max(0,Math.round(G.boss.hp*10)/10):null,won:!!G.save.won,heat:G.player.heat,gold:G.save.gold.length,fps:G.fps,deaths:G.save.deaths,time:G.save.time}},
    jump(place){const n=place==='boss'?4:+place;if(![1,2,3,4].includes(n))return false;const s=G.save;s.kilns=n-1;s.intro=true;s.won=false;s.cleared=[];s.valves=[];s.gold=s.gold.filter(k=>+k[0]<n);G.story.abort();G.story.menuT=null;G.ui.dead(false);G.canRetry=false;G.input.noLock=true;G.input.free=true;G.begin(n,-1,false);G.input.noLock=false;return true},
    game:G};window.ready=1};
setTimeout(boot,30);
