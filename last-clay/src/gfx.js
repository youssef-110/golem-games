// Renderer, the one clay material the whole world is made of, water, sky and the picture finish.
import * as THREE from 'three';
import { rng, clamp, lerp, TAU } from './core.js';

export const U = { // shared by every shader
  uTime: { value: 0 }, uWater: { value: 0 }, uTide: { value: 0 }, uFogC: { value: new THREE.Color() }, uFogM: { value: new THREE.Color() }, uFogD: { value: .012 }, uFogH: { value: 1 },
  uMoonDir: { value: new THREE.Vector3(.4, .6, -.5).normalize() }, uMoonC: { value: new THREE.Color() }, uTex: { value: null }, uMoss: { value: new THREE.Color(.1, .2, .1) }, uMossA: { value: .5 },
  uKilnP: { value: new THREE.Vector3() }, uKilnR: { value: -10 }, uLamp: { value: 1 }, uCaust: { value: 1 }, uWind: { value: 1 }, uDust: { value: new THREE.Color(.3, .3, .3) }, uDustA: { value: 0 },
};
export const FOG = /*glsl*/`
uniform vec3 uFogC, uFogM, uMoonDir; uniform float uFogD, uFogH, uWater;
vec3 airFog(vec3 col, vec3 wp, vec3 cam){ vec3 d = wp - cam; float L = length(d); d /= max(L,1e-4); float h = exp(-max(wp.y-uWater,0.)*.16)*uFogH; float f = 1. - exp(-pow(L*uFogD*(.45+h),1.35)); vec3 fc = mix(uFogC, uFogM, pow(max(dot(d, uMoonDir),0.),5.)*.8); return mix(col, fc, clamp(f,0.,1.)); }`;

function clayTexture() { // RG slope, B height, A slow variation
  const S = 512, H = new Float32Array(S * S), A = new Float32Array(S * S), r = rng(42);
  const layer = (n, amp, T) => { const g = new Float32Array(n * n).map(() => r() * 2 - 1); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x / S * n, v = y / S * n, i = u | 0, j = v | 0; let a = u - i, b = v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const q = (k, l) => g[(k % n) + (l % n) * n]; T[y * S + x] += amp * lerp(lerp(q(i, j), q(i + 1, j), a), lerp(q(i, j + 1), q(i + 1, j + 1), a), b); } };
  layer(5, .55, A); layer(11, .3, A); layer(23, .15, A);
  layer(9, .5, H); layer(21, .3, H); layer(47, .12, H); layer(110, .07, H); layer(230, .05, H);
  for (let s = 0; s < 620; s++) { const x = r() * S, y = r() * S, an = r() * TAU, L = 16 + r() * 42, w = 5 + r() * 10, dp = .16 + r() * .24, c = Math.cos(an), q = Math.sin(an), m = Math.ceil(L + w * 2); // thumb strokes
    for (let j = -m; j <= m; j++) for (let i = -m; i <= m; i++) { const u = i * c + j * q, v = -i * q + j * c + Math.sin(u * .05) * 3, e = Math.max(0, Math.abs(u) - L) / w, d = Math.hypot(e, v / w); if (d > 1.5) continue; const k = d < 1 ? -(1 - d * d) * dp + Math.sin(v * 1.7) * .02 : (1.5 - d) * (d - 1) * 1.3 * dp; H[((y + j + S * 2 | 0) % S) * S + ((x + i + S * 2 | 0) % S)] += k * (u > 0 ? 1 : .75); } }
  for (let s = 0; s < 900; s++) { const x = r() * S | 0, y = r() * S | 0, w = 1 + r() * 2.2; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const d = Math.hypot(i, j) / w; if (d < 1.3) H[((y + j + S) % S) * S + ((x + i + S) % S)] -= .3 * Math.exp(-d * d * 2); } }
  const D = new Uint8Array(S * S * 4); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const o = y * S + x, h = (i, j) => H[((y + j + S) % S) * S + ((x + i + S) % S)]; D[o * 4] = clamp(.5 + (h(1, 0) - h(-1, 0)) * 1.3) * 255; D[o * 4 + 1] = clamp(.5 + (h(0, 1) - h(0, -1)) * 1.3) * 255; D[o * 4 + 2] = clamp(.5 + H[o] * .45) * 255; D[o * 4 + 3] = clamp(.5 + A[o] * .8) * 255; }
  const t = new THREE.DataTexture(D, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

// ---- The clay ----
export function clay({ tri = .33, rim = .25, bump = 1, dynamic = false, side = THREE.FrontSide, crackle = 0, instanced = false } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, side, envMapIntensity: 1 });
  const L = m.userData.u = { uTri: { value: tri }, uRim: { value: rim }, uBump: { value: bump }, uNear: { value: new THREE.Vector2(...(dynamic ? [.9, 2.4] : [.9, 2.1])) }, uFlash: { value: new THREE.Color(0, 0, 0) }, uAmb: { value: new THREE.Color(0, 0, 0) }, uWarm: { value: 0 }, uGold: { value: 0 }, uWetC: { value: 0 }, uGlaze: { value: 0 }, uGlazeC: { value: new THREE.Color(.1, .5, .4) }, uGlow: { value: 1 }, uSoft: { value: 0 }, uCut: { value: new THREE.Vector4(0, 0, 0, 0) }, uTintC: { value: new THREE.Color(1, 1, 1) } };
  if (dynamic) m.defines = { ...m.defines, DYN: 1 };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, L);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 aMat; attribute vec3 aL1, aL2; varying vec4 vMat; varying vec3 vL1, vL2, vTP, vTN, vW, vA0, vA1, vA2; uniform float uTime, uWind, uSoft;`)
      .replace('#include <project_vertex>', `
  if(aMat.w>.002){ vec3 q=(modelMatrix*vec4(transformed,1.)).xyz; float g=sin(uTime*1.3+q.x*.35+q.z*.27)+.5*sin(uTime*2.9+q.x*.9-q.z*.7); transformed += vec3(.16,0.,.1)*g*aMat.w*aMat.w*uWind; }
  if(uSoft>0.){ transformed += objectNormal*uSoft*sin(position.y*22.+uTime*9.)*.03; }
  #include <project_vertex>
  mat3 tm = mat3(1.);
  #ifdef USE_SKINNING
  tm = mat3(bindMatrixInverse)*mat3(skinMatrix)*mat3(bindMatrix);
  #endif
  #ifdef USE_INSTANCING
  tm = mat3(instanceMatrix);
  #endif
  mat3 nmx = normalMatrix*tm; vA0=nmx[0]; vA1=nmx[1]; vA2=nmx[2];
  #ifdef DYN
  vTP=position; vTN=normal;
  #else
  vTP=(modelMatrix*vec4(transformed,1.)).xyz; vTN=normal;
  #endif
  vMat=aMat; vL1=aL1; vL2=aL2;
  vec4 ww=vec4(transformed,1.);
  #ifdef USE_INSTANCING
  ww=instanceMatrix*ww;
  #endif
  vW=(modelMatrix*ww).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vMat; varying vec3 vL1, vL2, vTP, vTN, vW, vA0, vA1, vA2;
uniform vec2 uNear; uniform vec4 uCut; uniform sampler2D uTex; uniform vec3 uMoss, uFlash, uAmb, uMoonC, uKilnP, uDust, uGlazeC, uTintC; uniform float uTime, uTide, uMossA, uTri, uRim, uBump, uKilnR, uLamp, uCaust, uDustA, uWarm, uGold, uWetC, uGlaze, uGlow;
vec3 gBump; float gH; float gVein=0.; float gLit2; float gWet;
${FOG}`)
      .replace('#include <color_fragment>', `
  { float nd=length(vViewPosition); if(nd<uNear.y){ float th=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
    #ifndef DYN
    if(abs(vTN.y)<.75||vW.y>cameraPosition.y-.6)
    #endif
    if(smoothstep(uNear.x,uNear.y,nd)<=th) discard; }
    if(uCut.z>0.&&vViewPosition.z<uCut.w){ float th=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))); if(smoothstep(.8,1.08,length(gl_FragCoord.xy-uCut.xy)/uCut.z)<=th) discard; } } // a round window onto the golem
  vec3 aw=pow(abs(normalize(vTN)),vec3(4.)); aw/=aw.x+aw.y+aw.z+1e-5; vec3 tp=vTP*uTri;
  vec4 t1=texture2D(uTex,tp.zy), t2=texture2D(uTex,tp.xz), t3=texture2D(uTex,tp.xy);
  vec4 f1=texture2D(uTex,tp.zy*3.7+.3), f2=texture2D(uTex,tp.xz*3.7+.3), f3=texture2D(uTex,tp.xy*3.7+.3);
  vec2 g1=t1.xy-.5+(f1.xy-.5)*.6, g2=t2.xy-.5+(f2.xy-.5)*.6, g3=t3.xy-.5+(f3.xy-.5)*.6;
  gBump=vec3(0.,g1.y,g1.x)*aw.x+vec3(g2.x,0.,g2.y)*aw.y+vec3(g3.x,g3.y,0.)*aw.z;
  gH=t1.z*aw.x+t2.z*aw.y+t3.z*aw.z; float slow=t1.w*aw.x+t2.w*aw.y+t3.w*aw.z; float fine=f1.z*aw.x+f2.z*aw.y+f3.z*aw.z;
  vec3 cc=vColor.rgb*vColor.rgb*uTintC; float gloss=vMat.x;
  #ifdef DYN
  gWet=uWetC*smoothstep(.2,.8,slow+.2);
  float gl=uGlaze*smoothstep(.42,.5,(vTP.y*.55+(slow-.5)*.55)+uGlaze*.35); gl*=1.-smoothstep(.0,.08,vMat.y);
  cc=mix(cc,uGlazeC*(.65+.7*gH),gl); gloss=max(gloss,gl*.92);
  float ck=min(abs(slow-.5+(gH-.5)*.22),abs(slow-.66-(gH-.5)*.3)); float vein=smoothstep(.022,.006,ck)*uGold*step(vMat.y,.01); gVein=vein;
  cc=mix(cc,vec3(.95,.62,.16),vein); gloss=max(gloss,vein*.8);
  #else
  float wl=vW.y-uWater; float n0=(slow-.5)*.9;
  float tide=1.-smoothstep(-.05,.18,vW.y-uTide-.55-n0);            // where the flood once stood
  gWet=max(1.-smoothstep(.0,.3,wl-.12-n0*.4), tide*.55);
  float up=smoothstep(.35,.85,vTN.y); float moss=uMossA*smoothstep(.46,.66,slow+up*.16-.06*wl*step(0.,wl)*.5)*(.35+.65*up)*(1.-gloss)*step(vMat.y,.01);
  cc=mix(cc,uMoss*(.5+gH),moss*.85); gloss*=1.-moss*.8;
  cc=mix(cc,uDust*(.8+.4*fine),uDustA*up*smoothstep(.3,.62,slow+.1)*step(vMat.y,.01)); 
  cc=mix(cc,cc*vec3(.55,.62,.5),tide*.5*(1.-gloss));
  #endif
  cc*=mix(.62,1.32,gH)*mix(.82,1.16,slow)*mix(.92,1.08,fine); cc*=1.-.52*gWet*(1.-gloss*.7);
  diffuseColor.rgb*=cc;`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=mix(.93,.13,gloss)+(fine-.5)*.25*(1.-gloss*.6); roughnessFactor=mix(roughnessFactor,.28,gWet*.8); roughnessFactor=clamp(roughnessFactor,.07,1.);`)
      .replace('#include <normal_fragment_maps>', `{ float ba=uBump*(.35+.65*exp(-length(vViewPosition)*.045))*(1.-.72*gloss)*(1.-.4*gWet)*1.5; vec3 bv=gBump-vTN*dot(gBump,vTN); normal=normalize(normal-(vA0*bv.x+vA1*bv.y+vA2*bv.z)*ba); }`)
      .replace('#include <emissivemap_fragment>', `
  { float d=distance(vW.xz,uKilnP.xz); gLit2=smoothstep(uKilnR,uKilnR-7.,d); float on=mix(1.,gLit2,step(.5,vMat.z)); float fl=.88+.12*sin(uTime*3.+vW.x*2.1+vW.z*1.7)*sin(uTime*7.3+vW.z);
    totalEmissiveRadiance+=vColor.rgb*vColor.rgb*vMat.y*8.*on*fl*uGlow+vec3(1.,.5,.1)*gVein*(.32+.1*sin(uTime*2.4+vW.y*3.)); }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  { vec3 bk=vL1*vL1*6.*uLamp+vL2*vL2*6.*gLit2; bk*=.93+.07*sin(uTime*5.+vW.x+vW.z*.7); vec3 wn=inverseTransformDirection(normal,viewMatrix);
    #ifndef DYN
    float cw=vW.y-uWater; if(cw>-.5&&cw<2.6){ vec2 q=vec2(vW.x+vW.z*.7,vW.y*1.2+vW.z*.4-vW.x*.2); float c=texture2D(uTex,q*.16+uTime*vec2(.011,.02)).z-texture2D(uTex,q*.13-uTime*vec2(.017,.009)+.4).z; c=smoothstep(.055,.0,abs(c)); bk+=(uMoonC*.34+min(bk,vec3(1.))*.5)*c*smoothstep(2.6,.0,cw)*(1.-abs(wn.y)*.7)*uCaust; }
    #else
    bk+=uAmb*(.6+.4*wn.y); bk+=vec3(1.,.36,.08)*uWarm*(.4+.6*gH);
    #endif
    reflectedLight.indirectDiffuse+=bk*diffuseColor.rgb*.55;
    float fr=pow(1.-saturate(dot(normal,geometryViewDir)),3.); reflectedLight.indirectSpecular+=(uMoonC*.8+bk*.5)*fr*(uRim+gloss*.35)*smoothstep(-.6,.6,wn.y+.2);
  }`)
      .replace('#include <opaque_fragment>', `outgoingLight=mix(outgoingLight,uFlash,clamp(max(uFlash.r,max(uFlash.g,uFlash.b)),0.,.85));
  outgoingLight=airFog(outgoingLight,vW,cameraPosition);
  #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'clay' + (dynamic ? 'D' : 'S');
  return m;
}

// ---- Fullscreen helper ----
const fsGeo = new THREE.BufferGeometry(); fsGeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
class Pass { constructor(fs, u, defs = {}) { this.m = new THREE.ShaderMaterial({ uniforms: u, defines: defs, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: fs }); this.s = new THREE.Scene(); const q = new THREE.Mesh(fsGeo, this.m); q.frustumCulled = false; this.s.add(q); } go(r, t) { r.setRenderTarget(t); r.render(this.s, fsCam); } }

export class Gfx {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false; r.autoClear = true; r.info.autoReset = false;
    U.uTex.value = clayTexture();
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(52, 16 / 9, .12, 700);
    this.moon = new THREE.DirectionalLight(0xffffff, 2); this.moon.castShadow = true; const sh = this.moon.shadow; sh.mapSize.set(2048, 2048); sh.camera.near = 1; sh.camera.far = 130; sh.bias = -.0006; sh.normalBias = .11; sh.radius = 2.5; this.setShadow(26);
    this.hemi = new THREE.HemisphereLight(0x8899ff, 0x221100, 1); this.scene.add(this.moon, this.moon.target, this.hemi);
    this.pts = [0, 1, 2, 3].map(() => { const l = new THREE.PointLight(0xffa050, 0, 12, 1.6); this.scene.add(l); return l; });
    this.scale = 1; this.exposure = 1; this.grade = { lift: new THREE.Color(0, 0, 0), sh: new THREE.Color(.9, .95, 1.1), hi: new THREE.Color(1.08, 1, .9), sat: 1.08, con: 1.05 };
    this.fade = 1; this.hurt = 0; this.warp = 0; this.bars = 0; this.dof = 1; this.quality = 1; this.auto = 1; this.ptr = Math.min(devicePixelRatio || 1, 1.5);
    this.pmrem = new THREE.PMREMGenerator(r); this.mkPost(); this.resize(); addEventListener('resize', () => this.resize());
    this.mcam = new THREE.PerspectiveCamera(); this.texM = { value: new THREE.Matrix4() }; this.water = null; this.frame = 0;
  }
  setShadow(s) { const c = this.moon.shadow.camera; c.left = c.bottom = -s; c.right = c.top = s; c.updateProjectionMatrix(); this.shS = s; }
  resize() {
    const w = innerWidth, h = innerHeight, pr = this.ptr * this.quality * this.auto; this.r.setPixelRatio(pr); this.r.setSize(w, h, false); this.r.domElement.style.width = '100%'; this.r.domElement.style.height = '100%'; const W = this.W = Math.max(2, Math.floor(w * pr)), H = this.H = Math.max(2, Math.floor(h * pr));
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); for (const t of this.tg || []) t.dispose(); this.tg = [];
    const T = (a, b, o = {}) => { const t = new THREE.WebGLRenderTarget(Math.max(1, a | 0), Math.max(1, b | 0), { type: THREE.HalfFloatType, depthBuffer: false, ...o }); this.tg.push(t); return t; };
    this.main = T(W, H, { samples: 4, depthBuffer: true }); this.main.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType);
    this.refl = T(W * .42, H * .42, { depthBuffer: true, samples: 0 }); this.ao = T(W / 2, H / 2, { type: THREE.UnsignedByteType }); this.ao2 = T(W / 2, H / 2, { type: THREE.UnsignedByteType });
    this.bl = []; for (let i = 0; i < 6; i++) this.bl.push(T(W >> i + 1, H >> i + 1)); this.bu = []; for (let i = 0; i < 5; i++) this.bu.push(T(W >> i + 1, H >> i + 1));
  }
  mkPost() {
    const v2 = () => ({ value: new THREE.Vector2() }), t = () => ({ value: null });
    this.pAO = new Pass(`varying vec2 vUv; uniform sampler2D d; uniform vec2 px; uniform vec4 pj; uniform float uF; 
      float lz(vec2 u){ float z=texture2D(d,u).x*2.-1.; return pj.w/(z+pj.z); } vec3 vp(vec2 u){ vec2 ds=vec2(textureSize(d,0)); u=(floor(u*ds)+.5)/ds; float z=lz(u); return vec3((u*2.-1.)*pj.xy*z,-z); }
      void main(){ vec3 p=vp(vUv); if(-p.z>90.){ gl_FragColor=vec4(1.); return; } vec3 a=vp(vUv+vec2(px.x,0.))-p,b=p-vp(vUv-vec2(px.x,0.)),c=vp(vUv+vec2(0.,px.y))-p,e=p-vp(vUv-vec2(0.,px.y)); vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));
      float r=.75, o=0., an=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00583))))*6.283; float sr=r/(-p.z*pj.y)*.5; sr=min(sr,.16);
      for(int i=0;i<12;i++){ float f=(float(i)+.6)/12.; float q=an+float(i)*2.4; vec2 u=vUv+vec2(cos(q)*pj.y/pj.x,sin(q))*sr*f; vec3 s=vp(u)-p; float l=dot(s,s); o+=max(0.,dot(s,n)-.02*(-p.z)*.12-.012)/(l+.02)*smoothstep(r*r*2.,0.,l); }
      gl_FragColor=vec4(clamp(1.-o*.34*r,0.,1.)); }`, { d: t(), px: v2(), pj: { value: new THREE.Vector4() }, uF: { value: 0 } });
    this.pAB = new Pass(`varying vec2 vUv; uniform sampler2D t,d; uniform vec2 dir; uniform vec2 zz; float lz(vec2 u){ return zz.y/(texture2D(d,u).x*2.-1.+zz.x); } void main(){ float z=lz(vUv),s=0.,w=0.; for(int i=-3;i<=3;i++){ vec2 u=vUv+dir*float(i); float k=exp(-abs(lz(u)-z)*6./(.3+z*.05)); s+=texture2D(t,u).x*k; w+=k; } gl_FragColor=vec4(s/w); }`, { t: t(), d: t(), dir: v2(), zz: v2() });
    this.pD = new Pass(`varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float first; void main(){ vec3 c=texture2D(t,vUv).rgb*4.; c+=texture2D(t,vUv+px*vec2(1.,1.)).rgb+texture2D(t,vUv+px*vec2(-1.,1.)).rgb+texture2D(t,vUv+px*vec2(1.,-1.)).rgb+texture2D(t,vUv-px).rgb; c/=8.; if(first>.5) c=min(c,vec3(14.)); gl_FragColor=vec4(c,1.); }`, { t: t(), px: v2(), first: { value: 0 } });
    this.pUp = new Pass(`varying vec2 vUv; uniform sampler2D t,b; uniform vec2 px; uniform float k; void main(){ vec3 c=vec3(0.); c+=texture2D(t,vUv+px*vec2(-1.,0.)).rgb*2.+texture2D(t,vUv+px*vec2(1.,0.)).rgb*2.+texture2D(t,vUv+px*vec2(0.,1.)).rgb*2.+texture2D(t,vUv+px*vec2(0.,-1.)).rgb*2.+texture2D(t,vUv+px).rgb+texture2D(t,vUv-px).rgb+texture2D(t,vUv+px*vec2(1.,-1.)).rgb+texture2D(t,vUv+px*vec2(-1.,1.)).rgb; gl_FragColor=vec4(mix(texture2D(b,vUv).rgb,c/12.,k),1.); }`, { t: t(), b: t(), px: v2(), k: { value: .6 } });
    this.pF = new Pass(`varying vec2 vUv; uniform sampler2D t,ao,bl,b0,d,tex; uniform vec2 zz, moon, res; uniform float moonA,time,fade,hurt,expo,bars,dof,sat,con,warp; uniform vec3 cs,ch,lift,moonC,hurtC;
      float lz(vec2 u){ return zz.y/(texture2D(d,u).x*2.-1.+zz.x); }
      vec3 aces(vec3 x){ x*=.72; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      void main(){ vec2 uv=vUv; vec2 cv=uv-.5; uv+=cv*dot(cv,cv)*warp; float z=lz(uv); vec3 c=texture2D(t,uv).rgb; vec3 b=texture2D(bl,uv).rgb; float a=texture2D(ao,uv).x;
        float lu=dot(c,vec3(.3,.6,.1)); c*=mix(mix(vec3(.52,.42,.5)*.5,vec3(1.),a),vec3(1.),smoothstep(.6,2.,lu)*.8);
        float df=smoothstep(26.,110.,z)*dof; c=mix(c,texture2D(b0,uv).rgb,df*.85);
        c+=max(b-.12,0.)*.26+b*.035;
        vec3 ray=vec3(0.); if(moonA>.001){ vec2 dl=(moon-uv)*.055; vec2 u=uv; float w=1.; for(int i=0;i<14;i++){ u+=dl; vec2 q=step(vec2(0.),u)*step(u,vec2(1.)); ray+=max(texture2D(b0,u).rgb-.35,0.)*w*q.x*q.y; w*=.9; } c+=min(ray*.03,vec3(.5))*moonA*moonC; }
        c*=expo; c+=lift; c=aces(c); float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,sat); c*=mix(cs,ch,smoothstep(.05,.7,l)); c=mix(c,c*c*(3.-2.*c),con);
        vec4 pa=texture2D(tex,vUv*vec2(res.x/res.y,1.)*2.3); c*=.965+.07*pa.z;                       // paper-fine clay grain over everything
        float vg=smoothstep(1.15,.25,length(cv*vec2(1.15,1.))*1.25); c*=mix(.42,1.,vg); c=mix(c,hurtC,hurt*smoothstep(.2,.75,length(cv)));
        c+= (fract(sin(dot(gl_FragCoord.xy+fract(time)*61.,vec2(12.9898,78.233)))*43758.5)-.5)*.012;
        c=pow(max(c,0.),vec3(1./2.2)); float ir=1.-fade; if(ir>0.){ float n=texture2D(tex,vUv*vec2(res.x/res.y,1.)*.55).z*.7+texture2D(tex,vUv*1.9).z*.3; float r=length(cv*vec2(res.x/res.y,1.)); float edge=smoothstep(-.02,.05,(fade*1.45-r)+ (n-.5)*.5*step(.001,ir)); c*=mix(edge,1.,step(1.,fade)); if(fade<=0.) c=vec3(0.); }
        c*=step(bars,vUv.y)*step(vUv.y,1.-bars); gl_FragColor=vec4(c,1.); }`,
      { t: t(), ao: t(), bl: t(), b0: t(), d: t(), tex: U.uTex, zz: v2(), moon: v2(), res: v2(), moonA: { value: 0 }, time: U.uTime, fade: { value: 1 }, hurt: { value: 0 }, expo: { value: 1 }, bars: { value: 0 }, dof: { value: 1 }, sat: { value: 1 }, con: { value: 1 }, warp: { value: 0 }, cs: { value: this.grade.sh }, ch: { value: this.grade.hi }, lift: { value: this.grade.lift }, moonC: U.uMoonC, hurtC: { value: new THREE.Color(.05, .16, .2) } });
  }
  setMood(p) { // colours of a place
    U.uMoonDir.value.set(...p.moonDir).normalize(); U.uMoonC.value.setRGB(...p.moonC); U.uFogC.value.setRGB(...p.fog); U.uFogM.value.setRGB(...p.fogM); U.uFogD.value = p.fogD; U.uFogH.value = p.fogH ?? 1; U.uMoss.value.setRGB(...p.moss); U.uMossA.value = p.mossA; U.uDust.value.setRGB(...(p.dust || [0, 0, 0])); U.uDustA.value = p.dustA || 0; U.uWind.value = p.wind ?? 1; U.uCaust.value = p.caust ?? 1;
    this.moon.color.setRGB(...p.moonC); this.moon.intensity = p.moonI; this.hemi.color.setRGB(...p.skyA); this.hemi.groundColor.setRGB(...p.groundA); this.hemi.intensity = p.hemiI; this.exposure = p.expo ?? 1; const g = this.grade; g.sh.setRGB(...p.gsh); g.hi.setRGB(...p.ghi); g.lift.setRGB(...(p.lift || [0, 0, 0])); g.sat = p.sat ?? 1.1; g.con = p.con ?? .3; this.rays = p.rays ?? 1;
  }
  setEnv(sky) { if (this.envT) this.envT.dispose(); const s = new THREE.Scene(); const k = sky.clone(); k.position.set(0, 0, 0); s.add(k); const g = new THREE.Mesh(new THREE.CircleGeometry(300, 16), new THREE.MeshBasicMaterial({ color: U.uFogC.value.clone().multiplyScalar(.5) })); g.rotation.x = -Math.PI / 2; g.position.y = -6; s.add(g); this.envT = this.pmrem.fromScene(s, .02, .1, 900); this.scene.environment = this.envT.texture; this.scene.environmentIntensity = .9; }
  render(focus) {
    const r = this.r, cam = this.cam; this.frame++; r.info.reset();
    const md = U.uMoonDir.value, sl = this.moon; // shadow follows, snapped to texels
    const px = this.shS * 2 / 2048, f = focus; const sx = Math.round(f.x / (px * 8)) * px * 8, sz = Math.round(f.z / (px * 8)) * px * 8, sy = Math.round(f.y * 2) / 2; sl.target.position.set(sx, sy, sz); sl.position.set(sx + md.x * 60, sy + md.y * 60, sz + md.z * 60); sl.target.updateMatrixWorld(); r.shadowMap.needsUpdate = true;
    cam.updateMatrixWorld();
    if (this.sky) this.sky.position.copy(cam.position);
    if (this.water && this.water.visible) this.mirror();
    r.setRenderTarget(this.main); r.render(this.scene, cam);
    const e = cam.projectionMatrix.elements, zz = this.pAB.m.uniforms.zz.value.set(-e[10] * -1 * -1, 0); // z_ndc = (e10*z+e14)/-z
    const A = e[10], B = e[14]; zz.set(A * -1 * -1, 0); // depth = B/( ndc + A )*-1 -> solved below
    const zx = A, zy = B; // ndc = -A - B/z , z negative => dist = B/(-(ndc)-A)*... 
    // dist = -z ; ndc = -A + B/dist*1 -> dist = B/(ndc + A) with B negative & (ndc+A) negative
    zz.set(zx, zy);
    let u = this.pAO.m.uniforms; u.d.value = this.main.depthTexture; u.px.value.set(1 / this.main.width, 1 / this.main.height); u.pj.value.set(1 / e[0], 1 / e[5], zx, zy); this.pAO.go(r, this.ao);
    u = this.pAB.m.uniforms; u.d.value = this.main.depthTexture; u.t.value = this.ao.texture; u.dir.value.set(1 / this.ao.width, 0); this.pAB.go(r, this.ao2); u.t.value = this.ao2.texture; u.dir.value.set(0, 1 / this.ao.height); this.pAB.go(r, this.ao);
    u = this.pD.m.uniforms; let src = this.main; for (let i = 0; i < 6; i++) { u.t.value = src.texture; u.px.value.set(1 / src.width, 1 / src.height); u.first.value = i ? 0 : 1; this.pD.go(r, this.bl[i]); src = this.bl[i]; }
    u = this.pUp.m.uniforms; src = this.bl[5]; for (let i = 4; i >= 0; i--) { u.t.value = src.texture; u.b.value = this.bl[i].texture; u.px.value.set(1 / src.width, 1 / src.height); u.k.value = .62; this.pUp.go(r, this.bu[i]); src = this.bu[i]; }
    u = this.pF.m.uniforms; u.t.value = this.main.texture; u.ao.value = this.ao.texture; u.bl.value = this.bu[0].texture; u.b0.value = this.bl[1].texture; u.d.value = this.main.depthTexture; u.zz.value.set(zx, zy); u.res.value.set(this.W, this.H); u.fade.value = this.fade; u.hurt.value = this.hurt; u.expo.value = this.exposure; u.bars.value = this.bars; u.dof.value = this.dof; u.sat.value = this.grade.sat; u.con.value = this.grade.con; u.warp.value = this.warp;
    const mp = this._mp || (this._mp = new THREE.Vector3()); mp.copy(cam.position).addScaledVector(md, 400).project(cam); const vis = mp.z < 1 ? Math.max(0, 1 - Math.max(0, Math.max(Math.abs(mp.x), Math.abs(mp.y)) - .9) * 1.6) : 0; u.moon.value.set(mp.x * .5 + .5, mp.y * .5 + .5); u.moonA.value = vis * this.rays; this.pF.go(r, null);
  }
  mirror() {
    const c = this.cam, m = this.mcam, y = U.uWater.value, r = this.r; if (c.position.y < y) return; const V3 = THREE.Vector3;
    m.fov = c.fov; m.aspect = c.aspect; m.near = c.near; m.far = c.far; m.projectionMatrix.copy(c.projectionMatrix);
    const p = c.position, d = this._d || (this._d = new V3()), up = this._u || (this._u = new V3()); c.getWorldDirection(d); m.position.set(p.x, 2 * y - p.y, p.z); d.y *= -1; up.set(0, 1, 0).applyQuaternion(c.quaternion); up.y *= -1; m.up.copy(up); m.lookAt(m.position.x + d.x, m.position.y + d.y, m.position.z + d.z); m.updateMatrixWorld(); m.matrixWorldInverse.copy(m.matrixWorld).invert();
    this.texM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
    const pl = (this._pl || (this._pl = new THREE.Plane())).set(new V3(0, 1, 0), -(y - .05)).applyMatrix4(m.matrixWorldInverse), cp = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), pm = m.projectionMatrix, e = pm.elements, q = new THREE.Vector4((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(q)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w;
    m.projectionMatrixInverse.copy(pm).invert(); this.water.visible = false; const hid = this.hideInMirror || []; for (const h of hid) h.visible = false; const sn = r.shadowMap.needsUpdate; r.shadowMap.needsUpdate = false; if (this.sky) this.sky.position.copy(m.position); r.setRenderTarget(this.refl); r.render(this.scene, m); r.shadowMap.needsUpdate = sn; this.water.visible = true; for (const h of hid) h.visible = true; if (this.sky) this.sky.position.copy(c.position);
  }
}

// ---- Sky: gradient, painted cloud strokes, stars, a thumb-pressed moon ----
export function makeSky(p) {
  const u = { top: { value: new THREE.Color(...p.top) }, mid: { value: new THREE.Color(...p.mid) }, hor: { value: new THREE.Color(...p.hor) }, cl: { value: new THREE.Color(...p.cloud) }, uTex: U.uTex, uTime: U.uTime, uMoonDir: U.uMoonDir, uMoonC: U.uMoonC, uFogC: U.uFogC, uFogM: U.uFogM, ms: { value: p.moonSize ?? .05 }, ca: { value: p.clouds ?? .5 }, st: { value: p.stars ?? 1 }, dawn: { value: 0 } };
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: u, vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*viewMatrix*vec4((modelMatrix*vec4(position,1.)).xyz,1.); gl_Position=p.xyww; gl_Position.z*=.99999; }', fragmentShader: `varying vec3 d; uniform vec3 top,mid,hor,cl,uMoonDir,uMoonC,uFogC,uFogM; uniform sampler2D uTex; uniform float uTime,ms,ca,st,dawn;
    float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    void main(){ vec3 v=normalize(d); float y=max(v.y,0.); vec3 c=mix(hor,mid,smoothstep(0.,.22,y)); c=mix(c,top,smoothstep(.15,.75,y));
      float a=atan(v.z,v.x); vec2 q=v.xz/(y+.22); float cd=dot(v,uMoonDir);
      // brushed clouds
      vec2 w=vec2(texture2D(uTex,q*.09+uTime*.0012).a,texture2D(uTex,q*.09+.5).a)-.5; vec4 n1=texture2D(uTex,q*vec2(.05,.11)+w*.25+uTime*vec2(.0016,.0006)); vec4 n2=texture2D(uTex,q*vec2(.13,.3)+w*.4-uTime*vec2(.001,.0)); float n=n1.a*.72+n2.a*.28+(n2.z-.5)*.10;
      float k=smoothstep(.62-ca*.25,.80-ca*.2,n)*smoothstep(.02,.18,v.y); float lit=pow(max(cd,0.),6.);
      vec3 s=vec3(0.); vec2 g=vec2(a*46.,v.y*60.); vec2 id=floor(g); float r=h(id); if(r>.955){ vec2 o=fract(g)-.5-(vec2(h(id+3.),h(id+7.))-.5)*.6; float tw=.6+.4*sin(uTime*(1.+r*3.)+r*90.); s=vec3(.9,.95,1.)*smoothstep(.16,.0,length(o))*tw*(h(id+1.)*1.6+.25); } c+=s*st*(1.-k)*smoothstep(.05,.3,v.y);
      c=mix(c,cl*(.55+.6*n2.z)+uMoonC*(lit*.9+pow(max(cd,0.),40.)*1.4)*(1.-smoothstep(.55,.95,n)*.5),k*.88);
      vec3 mx=normalize(cross(vec3(0.,1.,0.),uMoonDir)), my=cross(uMoonDir,mx); vec2 mp=vec2(dot(v,mx),dot(v,my))/ms; float ml=length(mp); if(cd>0.){ float e=smoothstep(1.02,.95,ml+(texture2D(uTex,mp*.2).z-.5)*.05); float sw=sin(length(mp-vec2(.12,-.08))*21.+texture2D(uTex,mp*.12).a*5.)*.5+.5; float pr=mix(.8,1.12,sw)*(1.-.28*texture2D(uTex,mp*.17+.2).z*smoothstep(1.,.2,ml)); c=mix(c,uMoonC*3.1*pr,e*(1.-k*.65)); c+=uMoonC*(.10/(ml*ml*.35+.6)+.05*exp(-ml*.35))*(1.-e); }
      if(dawn>0.){ vec3 dc=mix(vec3(1.5,.62,.28),vec3(.62,.5,.62),smoothstep(0.,.35,y)); dc=mix(dc,vec3(.2,.34,.58),smoothstep(.25,.9,y)); dc+=vec3(1.6,.7,.25)*pow(max(dot(v,normalize(vec3(uMoonDir.x,.08,uMoonDir.z))),0.),12.); dc=mix(dc,vec3(1.3,.6,.45),k*.6); c=mix(c,dc,dawn); }
      { vec3 fc=mix(uFogC,uFogM,pow(max(cd,0.),5.)*.8); c=mix(fc,c,smoothstep(-.005,.16,v.y+(texture2D(uTex,vec2(a*.35,.3)).a-.5)*.05)); }
      gl_FragColor=vec4(c,1.); }` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(300, 40, 24), m); s.frustumCulled = false; s.renderOrder = -5; s.userData.u = u; return s;
}

// ---- Water ----
export const rip = Array.from({ length: 10 }, () => new THREE.Vector4(0, 0, -99, 0)); let ri = 0;
export function ripple(x, z, a = 1) { const v = rip[ri = (ri + 1) % rip.length]; v.set(x, z, U.uTime.value, a); }
export function makeWater(gfx, p, height, area) { // height(x,z) -> top of solid things; area [x0,z0,x1,z1]
  const N = 320, D = new Uint16Array(N * N), [x0, z0, x1, z1] = area; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) D[j * N + i] = THREE.DataUtils.toHalfFloat(clamp(height(lerp(x0, x1, (i + .5) / N), lerp(z0, z1, (j + .5) / N)), -8, 8));
  const hm = new THREE.DataTexture(D, N, N, THREE.RedFormat, THREE.HalfFloatType); hm.minFilter = hm.magFilter = THREE.LinearFilter; hm.needsUpdate = true;
  const u = { ...U, tM: gfx.texM, tR: { value: null }, hm: { value: hm }, area: { value: new THREE.Vector4(x0, z0, x1 - x0, z1 - z0) }, deep: { value: new THREE.Color(...p.deep) }, shal: { value: new THREE.Color(...p.shal) }, foamC: { value: new THREE.Color(...p.foam) }, glow: { value: new THREE.Color(...(p.glow || [0, 0, 0])) }, glow2: { value: new THREE.Color(...(p.glow2 || [0, 0, 0])) }, glz: { value: p.glaze || 0 }, chop: { value: p.chop ?? 1 }, rip: { value: rip }, alpha: { value: p.alpha ?? 1 } };
  const m = new THREE.ShaderMaterial({ transparent: true, uniforms: u, vertexShader: 'varying vec3 w; varying vec4 q; uniform mat4 tM; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; q=tM*p; gl_Position=projectionMatrix*viewMatrix*p; }', fragmentShader: `varying vec3 w; varying vec4 q; uniform sampler2D tR,hm,uTex; uniform vec4 area; uniform vec3 deep,shal,foamC,glow,glow2,uMoonC; uniform float uTime,glz,chop,alpha; uniform vec4 rip[10];
    ${FOG}
    void main(){ vec3 V=cameraPosition-w; float L=length(V); V/=L; vec2 p=w.xz; float t=uTime;
      vec4 a=texture2D(uTex,p*.045+t*vec2(.006,.004)), b=texture2D(uTex,p*.11-t*vec2(.009,-.007)), c=texture2D(uTex,p*.31+t*vec2(.02,.013));
      vec2 n=((a.xy-.5)*.7+(b.xy-.5)*.9+(c.xy-.5)*.55)*chop; float rf=0.;
      for(int i=0;i<10;i++){ float age=t-rip[i].z; if(age>2.6||age<0.) continue; vec2 d=p-rip[i].xy; float r=length(d); float R=age*2.1; float k=exp(-abs(r-R)*5.)*(1.-age/2.6)*rip[i].w; n+=d/max(r,.01)*sin((r-R)*13.)*k*.55; rf+=smoothstep(.16,.0,abs(r-R))*k*(.6+c.z); }
      n*=mix(1.,.35,smoothstep(20.,90.,L)); vec3 N=normalize(vec3(-n.x*.34,1.,-n.y*.34));
      vec2 hu=(p-area.xy)/area.zw; float g=texture2D(hm,hu).x; vec2 ib=step(vec2(0.),hu)*step(hu,vec2(1.)); g=mix(-4.,g,ib.x*ib.y); float dp=uWater-g;
      float fr=.03+.97*pow(1.-max(dot(N,V),0.),4.2); vec2 s=q.xy/q.w+n*.055*min(1.,3./L+.3); vec3 R=texture2D(tR,s).rgb;
      vec3 body=mix(shal,deep,smoothstep(.1,2.2,dp)); body*=.7+.6*a.z;
      if(glz>0.){ vec2 sw=p*.07+vec2(texture2D(uTex,p*.02+t*.004).a,texture2D(uTex,p*.02+.4-t*.003).a)*1.1; float v=texture2D(uTex,sw).a, z=texture2D(uTex,sw*2.1+.2).z; body=mix(body,glow,smoothstep(.45,.75,v)*glz*(.5+z)); body=mix(body,glow2,smoothstep(.62,.8,texture2D(uTex,sw*.8+.6).a)*glz*.9); fr=mix(fr,min(1.,fr*1.3+.05),glz); }
      vec3 col=mix(body,R,clamp(fr*1.15,0.,1.));
      vec3 H=normalize(V+uMoonDir); float sp=pow(max(dot(normalize(vec3(-n.x*.8,1.,-n.y*.8)),H),0.),190.); col+=uMoonC*sp*1.15*(.4+.6*smoothstep(.35,.7,a.z));
      float e=dp+(b.z-.5)*.22+sin(t*.8+a.a*18.)*.035; float f=smoothstep(.20,.10,e)*step(-.3,dp)*(.35+.65*smoothstep(.35,.6,c.z)); f+=smoothstep(.03,.0,abs(e-.33))*.35*smoothstep(.45,.6,b.a); f=max(f,rf*.5);
      f*=smoothstep(70.,20.,L); col=mix(col,foamC*(.6+.5*c.z),clamp(f,0.,1.)*.62);
      col=airFog(col,w,cameraPosition); float al=mix(.62,1.,smoothstep(.0,.9,dp)); al=max(al,fr); gl_FragColor=vec4(col,mix(1.,al,alpha)); }` });
  u.tR = m.uniforms.tR = { get value() { return gfx.refl.texture; } };
  const g = new THREE.PlaneGeometry(900, 900); g.rotateX(-Math.PI / 2); const w = new THREE.Mesh(g, m); w.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); w.renderOrder = 2; w.frustumCulled = false; w.userData.dispose = () => { hm.dispose(); m.dispose(); g.dispose(); }; return w;
}
