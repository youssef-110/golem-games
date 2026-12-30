const MAP={KeyW:'up',ArrowUp:'up',KeyS:'dn',ArrowDown:'dn',KeyA:'lf',KeyD:'rt',ArrowLeft:'cl',ArrowRight:'cr',Space:'jump',ShiftLeft:'dash',ShiftRight:'dash',KeyE:'use',KeyF:'throw',KeyQ:'burst',KeyJ:'atk',KeyK:'throw',Tab:'lock',KeyC:'lock',Escape:'pause',KeyP:'pause',Enter:'ok'};
export class Input{
  constructor(el){this.el=el;this.k={};this.e={};this.mx=0;this.my=0;this.wheel=0;this.want=false;
    addEventListener('keydown',ev=>{const a=MAP[ev.code];if(!a)return;if(['Tab','Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(ev.code)&&document.activeElement?.tagName!=='INPUT')ev.preventDefault();if(!ev.repeat){this.k[a]=1;this.e[a]=1;this.onkey?.(a,ev)}});
    addEventListener('keyup',ev=>{const a=MAP[ev.code];if(a)this.k[a]=0});addEventListener('blur',()=>{this.k={};setTimeout(()=>{if(!document.hasFocus())this.onblur?.()},120)});
    el.addEventListener('mousedown',ev=>{if(this.want&&!this.locked){this.lock();if(document.pointerLockElement!==el&&ev.button===0&&performance.now()-(this.lastUn||-1e9)>300){this.drag=true}}const a=['atk','lock','throw'][ev.button];if(a&&this.want){this.k[a]=1;this.e[a]=1;this.onkey?.(a,ev)}ev.preventDefault()});
    addEventListener('mouseup',ev=>{this.drag=false;const a=['atk','lock','throw'][ev.button];if(a)this.k[a]=0});el.addEventListener('contextmenu',e=>e.preventDefault());
    addEventListener('mousemove',ev=>{if(this.want&&(this.locked||this.free)){this.mx+=Math.max(-160,Math.min(160,ev.movementX||0));this.my+=Math.max(-160,Math.min(160,ev.movementY||0))}});
    addEventListener('wheel',ev=>{this.wheel+=Math.sign(ev.deltaY)},{passive:true});
    document.addEventListener('pointerlockchange',()=>{const was=this.locked;this.locked=document.pointerLockElement===el;if(was&&!this.locked){this.lastUn=performance.now();setTimeout(()=>{if(!this.locked&&this.want)this.onunlock?.()},120)}});document.addEventListener('pointerlockerror',()=>{this.free=true})}
  lock(){if(this.locked||this.noLock)return;try{const p=this.el.requestPointerLock?.();p?.catch?.(()=>{this.free=true})}catch{this.free=true}}
  unlock(){if(document.pointerLockElement)document.exitPointerLock()}
  hit(a){return!!this.e[a]}down(a){return!!this.k[a]}
  ax(){return[(this.k.rt?1:0)-(this.k.lf?1:0)+(this.vx||0),(this.k.dn?1:0)-(this.k.up?1:0)+(this.vz||0)]}
  end(){this.e={};this.mx=this.my=0;this.wheel=0}
}
