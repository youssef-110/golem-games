import * as Save from './save.js';
import {clamp} from './noise.js';
const cup=(full,gold)=>`<svg viewBox="0 0 40 44" class="cup ${full?'full':''}"><path class="body" d="M6 12 Q5 34 13 39 Q20 42 27 39 Q35 34 34 12 Q20 17 6 12Z"/><path class="glaze" d="M6 12 Q20 17 34 12 L34 20 Q31 27 28 21 Q25 17 23 24 Q20 30 17 22 Q14 17 11 23 Q8 26 6 20Z"/><ellipse class="lip" cx="20" cy="11.5" rx="14.5" ry="4.6"/><ellipse class="in" cx="20" cy="11.8" rx="11.5" ry="3"/>${gold?'<path class="gold" d="M12 37 L15 29 L13 25 L19 19 L18 15 M15 29 L21 32"/>':''}<path class="fl" d="M20 -1 Q27 6 23.500 11 Q20 14 16.500 11 Q14 6 18.500 5 Q18 2 20 -1Z"/></svg>`;
const KEYS=[['W A S D','walk'],['Mouse','look'],['Left click','strike, three in a row'],['Space','jump (strike in the air to slam)'],['Shift','roll through blows'],['Right click','throw ember (first kiln)'],['Q','white heat (third kiln)'],['E','use'],['Tab','keep your eyes on a foe'],['Esc','pause']];
export class UI{
  constructor(G){this.G=G;const r=this.r=document.getElementById('ui');r.innerHTML=`<canvas id="shadow" width="1280" height="720"></canvas><div id="bars"><i></i><i></i></div><div id="hud"><div id="cups"></div><div id="heat"><svg viewBox="0 0 220 18"><path class="tr" d="M8 9 Q30 3 55 9 T110 9 T165 9 T212 9"/><path class="fi" id="heatp" pathLength="100" d="M8 9 Q30 3 55 9 T110 9 T165 9 T212 9"/><path class="mk" d="M49 3v12M90 3v12M131 3v12M172 3v12"/></svg></div><div id="goldc"></div></div>
   <div id="boss"><span>The Elder</span><svg viewBox="0 0 600 16" preserveAspectRatio="none"><path class="tr" d="M4 8 Q80 4 160 8 T320 8 T480 8 T596 8"/><path class="gh" pathLength="100" d="M4 8 Q80 4 160 8 T320 8 T480 8 T596 8"/><path class="fi" pathLength="100" d="M4 8 Q80 4 160 8 T320 8 T480 8 T596 8"/></svg></div>
   <div id="lock"></div><div id="use"></div><div id="cap"></div><div id="hint"></div><div id="toast"></div><div id="title"></div><div id="skip">Hold Space to skip</div><div id="dead"><h2>Back to mud</h2><p>Press E to be shaped again</p></div><div id="menu"></div><div id="load"><b></b></div>`;
    this.$=k=>r.querySelector('#'+k);this.hx=[];this.sh=this.$('shadow').getContext('2d')}
  hud(on){this.r.classList.toggle('hudon',!!on)}
  hp(up){const p=this.G.player,n=Math.max(0,p.hp);this.$('cups').innerHTML=[...Array(p.maxHp)].map((_,i)=>cup(i<n,i>=5)).join('');const c=this.$('cups');c.className='';void c.offsetWidth;c.className=up?'up':'dn'}
  gold(n){const e=this.$('goldc');e.innerHTML=[...Array(9)].map((_,i)=>`<i class="${i<n?'on':''}${i%3===2?' g':''}"></i>`).join('');e.classList.add('show');clearTimeout(this.gt);this.gt=setTimeout(()=>e.classList.remove('show'),4500)}
  heatShake(){const h=this.$('heat');h.classList.remove('sh');void h.offsetWidth;h.classList.add('sh')}
  caption(s,t=3){const c=this.$('cap');c.textContent=s||'';c.classList.toggle('on',!!s);this.capT=t}
  hint(html,t=6){const h=this.$('hint');h.innerHTML=html;h.classList.add('on');this.hintT=t}
  once(k){const s=this.G.save.seen;if(s[k])return;s[k]=1;const H={fight:'<b>Left click</b> to strike &ensp; <b>Shift</b> to roll away'};if(H[k])this.hint(H[k],8)}
  toast(s,t=2.2){const e=this.$('toast');e.innerHTML=s;e.classList.add('on');this.toastT=t}
  title(s){const e=this.$('title');e.textContent=s;e.classList.remove('on');void e.offsetWidth;e.classList.add('on')}
  bars(on){this.$('bars').classList.toggle('on',on)}
  skip(q){const e=this.$('skip');e.classList.toggle('on',q!=null);if(q!=null)e.style.setProperty('--q',q)}
  boss(b){this.b=b;this.$('boss').classList.toggle('on',!!b);if(b)this.bg=1}
  dead(on){this.$('dead').classList.toggle('on',on)}
  shadow(on){this.$('shadow').classList.toggle('on',on)}
  wait(f){this.menu(null);this.loading(true);setTimeout(()=>{f();requestAnimationFrame(()=>this.loading(false))},90)}
  loading(on,s){this.$('load').classList.toggle('on',on)}
  menu(k){const m=this.$('menu'),G=this.G;this.mk=k;m.className=k||'';if(!k){m.innerHTML='';return}const b=(t,f,c='')=>{const e=document.createElement('button');e.innerHTML=t;e.className=c;e.onclick=()=>{G.audio.resume();G.sfx('ok');f()};e.onmouseenter=()=>G.sfx('ui');return e};
    m.innerHTML='';const w=document.createElement('div');w.className='pan';m.append(w);const go=(q)=>{this.from=k;this.menu(q)};
    if(k==='main'){const sv=Save.load();if(sv&&(sv.intro||sv.place>1)&&!sv.won)w.append(b(`Continue <small>${['','The Row','The Glazeworks','The Clay Pits','The Sea Gate'][sv.place]||''}</small>`,()=>this.wait(()=>G.cont())));w.append(b('New game',()=>sv&&(sv.intro||sv.place>1)&&!sv.won?this.menu('sure'):this.wait(()=>G.newGame())),b('How to play',()=>go('keys')),b('Settings',()=>go('set')))}
    if(k==='sure'){w.innerHTML='<p>This washes away the road you have walked.</p>';w.append(b('Start over',()=>this.wait(()=>G.newGame())),b('Keep it',()=>this.menu('main')))}
    if(k==='pause'){w.innerHTML='<h2>Resting</h2>';w.append(b('Go on',()=>G.unpause()),b('Back to the last fire',()=>{G.ui.menu(null);G.audio.duck(false);G.input.want=true;G.input.lock();G.story.abort();G.load(G.place,G.save.shrine);G.st='play';G.fade=1;G.fadeTo=0}),b('How to play',()=>go('keys')),b('Settings',()=>go('set')),b('Leave to title',()=>{G.audio.duck(false);G.store();G.story.abort();G.toMenu()}))}
    if(k==='keys'){w.innerHTML='<h2>How to play</h2><dl>'+KEYS.map(([a,c])=>`<dt>${a}</dt><dd>${c}</dd>`).join('')+'</dl>';w.append(b('Back',()=>this.menu(this.from||'main')))}
    if(k==='set'){w.innerHTML='<h2>Settings</h2>';const S=G.set;const sl=(n,key,a,z,st)=>{const l=document.createElement('label');l.innerHTML=`<span>${n}</span><input type="range" min="${a}" max="${z}" step="${st}" value="${S[key]}">`;l.querySelector('input').oninput=e=>{S[key]=+e.target.value;Save.storeSettings(S);G.audio.volumes()};w.append(l)},ck=(n,key)=>{const l=document.createElement('label');l.innerHTML=`<span>${n}</span><input type="checkbox" ${S[key]?'checked':''}>`;l.querySelector('input').onchange=e=>{S[key]=e.target.checked;Save.storeSettings(S)};w.append(l)};
      sl('Music','music',0,1,.05);sl('Sounds','sound',0,1,.05);sl('Mouse speed','mouse',.2,2.5,.05);ck('Flip up and down','invert');ck('Camera shake','shake');w.append(b('Back',()=>this.menu(this.from||'main')))}
    if(k==='end'){const s=G.save,min=Math.floor(s.time/60),sec=String(Math.floor(s.time%60)).padStart(2,'0');w.innerHTML=`<h1>Lowfire</h1><p>${min}:${sec} on the road &ensp;·&ensp; ${s.gold.length} of 9 gold &ensp;·&ensp; ${s.deaths===0?'never broken':s.deaths===1?'shaped again once':'shaped again '+s.deaths+' times'}</p>`;w.append(b('Back to the start',()=>G.toMenu()))}}
  back(){if(this.mk==='pause')this.G.unpause();else if(this.mk&&this.mk!=='main'&&this.mk!=='end')this.menu(this.from||'main')}
  update(dt){const G=this.G,p=G.player;const T=(k,id)=>{if(this[k]>0){this[k]-=dt;if(this[k]<=0)this.$(id).classList.remove('on')}};T('capT','cap');T('hintT','hint');T('toastT','toast');
    const h=this.$('heat');h.classList.toggle('on',G.save.kilns>0);h.classList.toggle('max',G.save.kilns>=3&&p.heat>=100);if(this.lh!==p.heat){this.lh=p.heat;this.$('heatp').style.strokeDasharray=`${p.heat} 200`}
    const u=G.useT&&G.st==='play'?G.useT.t:'';if(u!==this.lu){this.lu=u;const e=this.$('use');if(u)e.innerHTML=`<b>E</b> ${u}`;e.classList.toggle('on',!!u)}
    if(this.b){const q=clamp(this.b.hp/this.b.max);this.bg=Math.max(q,this.bg-dt*.12);const f=this.r.querySelector('#boss .fi'),g=this.r.querySelector('#boss .gh');f.style.strokeDasharray=`${q*100} 200`;g.style.strokeDasharray=`${this.bg*100} 200`}
    const L=G.lock,e=this.$('lock');if(L&&G.st==='play'){const v=G.world.cam.position.clone().set(L.x,L.cy??L.y+.6,L.z).project(G.world.cam);e.style.transform=`translate(${(v.x*.5+.5)*innerWidth}px,${(-v.y*.5+.5)*innerHeight}px)`;e.classList.toggle('on',v.z<1)}else e.classList.remove('on')}
}
