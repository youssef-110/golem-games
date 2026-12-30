const K='lowfire.save.v1',S='lowfire.settings.v1';
export const fresh=()=>({place:1,shrine:-1,cleared:[],gold:[],valves:[],kilns:0,time:0,deaths:0,won:false,seen:{},intro:false});
export const load=()=>{try{const s=JSON.parse(localStorage.getItem(K));return s&&s.place?{...fresh(),...s}:null}catch{return null}};
export const store=s=>{try{localStorage.setItem(K,JSON.stringify(s))}catch{}};
export const wipe=()=>{try{localStorage.removeItem(K)}catch{}};
export const settings=()=>{const d={music:.7,sound:.8,mouse:1,invert:false,shake:true};try{return{...d,...JSON.parse(localStorage.getItem(S)||'{}')}}catch{return d}};
export const storeSettings=s=>{try{localStorage.setItem(S,JSON.stringify(s))}catch{}};
