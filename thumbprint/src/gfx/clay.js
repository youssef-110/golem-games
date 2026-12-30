// One material for the whole world: hand-worked clay with fingerprints, throwing rings,
// dripping glaze, cobalt brushwork, windows that wake when the warm ring passes.
import * as THREE from 'three';
import { noise2, fbm2, rng, clamp, smooth, TAU } from '../core/math.js';

export const G = { // uniforms shared by every material
  uTime: { value: 0 }, uWarmC: { value: new THREE.Vector3() }, uWarmR: { value: 0 },
  uInk: { value: new THREE.Color(0x1c3f8f) }, uRim: { value: new THREE.Color(0x5f8fc0) },
  uFogCol: { value: new THREE.Color(0x0d2233) }, uFogCol2: { value: new THREE.Color(0x3a6a80) },
  uFogD: { value: new THREE.Vector4(.018, .10, .0, 1) }, // density, height falloff, base y, max
  uMoonDir: { value: new THREE.Vector3(.3, .5, -.6).normalize() },
  uWin: { value: new THREE.Color(0xff9a3c) }, uWet: { value: 1 },
  uEye: { value: new THREE.Vector4(0, 0, 0, 0) }, // where the golem is; w = 1 while nothing may stand between him and the lens
  uDetail: { value: null }, uPat: { value: null },
};

function makeDetail(S = 512) { // tiling height: lumps, finger marks, tool scratches -> normal(xy), height, mottling
  const H = new Float32Array(S * S), M = new Float32Array(S * S), r = rng(11);
  const per = (x, y, f, s) => { // periodic value noise
    const v = (X, Y) => { X = ((X % f) + f) % f; Y = ((Y % f) + f) % f; const n = Math.sin(X * 127.1 + Y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); };
    x *= f; y *= f; const X = Math.floor(x), Y = Math.floor(y); x -= X; y -= Y; x = x * x * (3 - 2 * x); y = y * y * (3 - 2 * y);
    return (v(X, Y) * (1 - x) + v(X + 1, Y) * x) * (1 - y) + (v(X, Y + 1) * (1 - x) + v(X + 1, Y + 1) * x) * y;
  };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S, i = y * S + x;
    H[i] = per(u, v, 5, 1) * 2.2 + per(u, v, 11, 2) * 1.1 + per(u, v, 27, 3) * .42 + per(u, v, 90, 4) * .16 + per(u, v, 200, 5) * .09;
    M[i] = per(u, v, 4, 6) * .5 + per(u, v, 9, 7) * .3 + per(u, v, 33, 8) * .2;
  }
  const stamp = (cx, cy, R, fn) => { for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const k = ((cy + j + S) % S) * S + ((cx + i + S) % S); H[k] += fn(i, j); } };
  for (let n = 0; n < 34; n++) { // finger marks: a soft dent with curved ridges
    const R = r.int(20, 34), a = r() * TAU, ca = Math.cos(a), sa = Math.sin(a), ph = r() * 9, ox = r.range(-.3, .3) * R;
    stamp(r.int(0, S - 1), r.int(0, S - 1), R, (i, j) => {
      const x = (i * ca + j * sa) * 1.35, y = -i * sa + j * ca, d = Math.hypot(x, y) / R; if (d > 1) return 0;
      const w = (1 - d * d) ** 2, rr = Math.hypot(x - ox * .4, y * .75 + R * .15);
      return w * (-.55 + .16 * Math.sin(rr * 1.45 + ph + noise2(x * .1, y * .1 + ph) * 2.2));
    });
  }
  for (let n = 0; n < 26; n++) { let x = r() * S, y = r() * S, a = r() * TAU; const L = r.int(15, 70); for (let k = 0; k < L; k++) { x += Math.cos(a); y += Math.sin(a); a += r.range(-.05, .05); stamp(x | 0, y | 0, 2, (i, j) => -.09 * Math.exp(-(i * i + j * j) * .6)); } }
  const D = new Uint8Array(S * S * 4), g = (x, y) => H[((y + S) % S) * S + (x + S) % S];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4;
    D[i] = clamp(.5 - (g(x + 1, y) - g(x - 1, y)) * 1.5) * 255; D[i + 1] = clamp(.5 - (g(x, y + 1) - g(x, y - 1)) * 1.5) * 255;
    D[i + 2] = clamp(g(x, y) / 4) * 255; D[i + 3] = clamp((M[y * S + x] - .5) * 1.9 + .5) * 255;
  }
  const t = new THREE.DataTexture(D, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}

// Pattern atlas: 8 brush bands, used as uv = (repeats, (row + 0..1) / 8). Row 0 is empty.
export const BAND = { none: 0, waves: 1, leaves: 2, fish: 3, dots: 4, scroll: 5, petals: 6, lines: 7 };
function makePattern() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const x = c.getContext('2d'), r = rng(5);
  x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 1024); x.lineCap = 'round'; x.lineJoin = 'round';
  const brush = (pts, w0, w1, al = 1) => { // a stroke that swells and runs dry like a loaded brush
    for (let k = 0; k < pts.length - 1; k++) { const [ax, ay] = pts[k], [bx, by] = pts[k + 1], n = Math.ceil(Math.hypot(bx - ax, by - ay) / 2);
      for (let i = 0; i < n; i++) { const t = (k + i / n) / (pts.length - 1), w = (w0 + (w1 - w0) * Math.sin(t * Math.PI)) * (1 + noise2(ax + i * .2, t * 9) * .16); x.globalAlpha = al * (.55 + .4 * noise2(ax * .1 + i * .12, by * .1) + .2); x.beginPath(); for (const o of [-1024, 0, 1024]) x.arc(ax + (bx - ax) * i / n + o, ay + (by - ay) * i / n, w / 2, 0, 7); x.fill(); } } x.globalAlpha = 1; };
  const curve = (f, n = 24) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  const row = k => (7 - k) * 128; x.fillStyle = '#fff';
  const edge = k => { brush(curve(t => [t * 1024, row(k) + 10 + noise2(t * 8, k) * 2]), 5, 7); brush(curve(t => [t * 1024, row(k) + 118 + noise2(t * 8, k + 5) * 2]), 5, 7); };
  for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) brush(curve(t => [i * 128 + t * 128 + j * 20, row(1) + 36 + j * 26 - Math.sin(t * Math.PI) * 26]), 2, 11 - j * 2); edge(1);
  for (let i = 0; i < 8; i++) { const o = i * 128 + 64, y = row(2) + 64; brush(curve(t => [o - 64 + t * 128, y + Math.sin(t * TAU) * 14]), 4, 6); for (const s of [-1, 1]) for (let j = 0; j < 3; j++) brush(curve(t => [o - 40 + j * 36 + t * 26, y + s * (6 + Math.sin(t * 2.2) * 34)]), 2, 17); }
  for (let i = 0; i < 4; i++) { const o = i * 256 + 128, y = row(3) + 64 + (i % 2) * 8; for (const s of [-1, 1]) brush(curve(t => [o - 80 + t * 130, y + s * Math.sin(t * Math.PI) * 30]), 3, 9); brush(curve(t => [o + 50 + t * 42, y - t * 30]), 3, 13); brush(curve(t => [o + 50 + t * 42, y + t * 30]), 3, 13); for (let j = 0; j < 3; j++) brush(curve(t => [o - 30 + j * 24 - Math.sin(t * Math.PI) * 9, y - 18 + t * 36]), 2, 7); x.beginPath(); x.arc(o - 58, y - 6, 6, 0, 7); x.fill(); brush(curve(t => [o - 128 + t * 256, row(3) + 112 + Math.sin(t * TAU * 2) * 6]), 3, 6); }
  for (let i = 0; i < 16; i++) { x.beginPath(); x.ellipse(i * 64 + 32, row(4) + 64 + r.range(-4, 4), 15 + r() * 3, 18 + r() * 3, r(), 0, 7); x.fill(); } edge(4);
  for (let i = 0; i < 4; i++) { const o = i * 256 + 128, y = row(5) + 64; brush(curve(t => { const a = t * 11, q = 42 * (1 - t * .86); return [o - 30 + Math.cos(a) * q, y + Math.sin(a) * q]; }, 60), 5, 11); brush(curve(t => [o + 12 + t * 110, y + 40 - Math.sin(t * 2.6) * 70]), 3, 13); } edge(5);
  for (let i = 0; i < 6; i++) { const o = i * 1024 / 6 + 85, y = row(6) + 66; for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; brush([[o + Math.cos(a) * 13, y + Math.sin(a) * 13], [o + Math.cos(a) * 30, y + Math.sin(a) * 30], [o + Math.cos(a) * 46, y + Math.sin(a) * 46]], 3, 20); } }
  for (const [d, w] of [[24, 7], [50, 16], [80, 5], [98, 5]]) brush(curve(t => [t * 1024, row(7) + d + noise2(t * 6, d) * 5]), w, w + 3);
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
export function initClay() { G.uDetail.value = makeDetail(); G.uPat.value = makePattern(); }

// far or dark lamps cost nothing: the seven pooled lights are only worked out where they reach
{ const K = 'lights_fragment_begin', c = THREE.ShaderChunk[K], a = c.indexOf('getPointLightInfo'), b = c.indexOf('RE_Direct(', a), e = c.indexOf(';', b); if (a > 0 && b > 0) THREE.ShaderChunk[K] = c.slice(0, b) + 'if ( directLight.visible ) ' + c.slice(b, e + 1) + c.slice(e + 1); }

export const FOG_GLSL = `
uniform vec3 uFogCol, uFogCol2, uMoonDir; uniform vec4 uFogD;
vec3 applyFog(vec3 c, vec3 wp){
  vec3 d = wp - cameraPosition; float L = length(d); vec3 v = d / max(L, .001);
  float b = uFogD.y, y0 = max(cameraPosition.y - uFogD.z, 0.), dy = v.y * L * b;
  float I = uFogD.x * exp(-b * y0) * L * (abs(dy) > .001 ? (1. - exp(-dy)) / dy : 1.);
  float f = min(1. - exp(-I), uFogD.w);
  float m = pow(max(dot(v, uMoonDir), 0.), 5.);
  return mix(c, mix(uFogCol, uFogCol2, clamp(m * .85 + smoothstep(-.05,.35,v.y)*.18, 0., 1.)), f);
}`;

const VERT_HEAD = `
attribute vec4 aGlaze; attribute vec4 aSurf; attribute vec2 aPat;
varying vec4 vGlaze, vSurf; varying vec3 vRest, vRestN, vWP; varying vec2 vPat;
varying mat3 vB;
uniform float uSway, uTime;
`;
const FRAG_HEAD = `
varying vec4 vGlaze, vSurf; varying vec3 vRest, vRestN, vWP; varying vec2 vPat;
varying mat3 vB;
uniform sampler2D uDetail, uPat; uniform float uScale, uTime, uWarmR, uBoil, uBump, uFlash, uCrack, uGold, uFired, uWet, uHeat, uDissolve, uGlz, uSee, uNear, uFill; uniform vec4 uEye; uniform vec3 uWarmC, uInk, uRim, uWin;
${FOG_GLSL}
float cGl, cWin, cEm, cCr, cGd, cInk; vec4 cD; vec3 cFlash;
float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float crackD(vec3 p){ // distance to a jagged net, for damage and gold seams
  vec3 q = p + (texture2D(uDetail, p.xy*.21).rgb - .5) * .5; vec3 i = floor(q), f = fract(q); float a = 9., b = 9.;
  for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) for(int z=-1;z<=1;z++){ vec3 g = vec3(x,y,z); vec3 o = fract(sin(vec3(dot(i+g,vec3(127.1,311.7,74.7)),dot(i+g,vec3(269.5,183.3,246.1)),dot(i+g,vec3(113.5,271.9,124.6))))*43758.5453); float d = length(g+o-f); if(d<a){b=a;a=d;} else if(d<b) b=d; }
  return b - a; }
`;
export function clayMaterial(o = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, metalness: 0, side: o.side ?? THREE.FrontSide, envMapIntensity: .9 });
  const u = m.userData.u = {
    uScale: { value: o.scale ?? .42 }, uBoil: { value: o.boil ?? 0 }, uBump: { value: o.bump ?? 1 }, uFlash: { value: 0 }, uCrack: { value: 0 }, uGold: { value: 0 },
    uFired: { value: o.fired ?? 0 }, uHeat: { value: 0 }, uSway: { value: o.sway ?? 0 }, uDissolve: { value: 0 }, uGlz: { value: 0 }, uSee: { value: o.see ?? 0 }, uFill: { value: 0 }, uNear: { value: !o.see ? 0 : o.sway ? 3.2 : .8 },
  };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, G, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_HEAD)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vGlaze = aGlaze; vSurf = aSurf; vPat = aPat; vRest = position; vRestN = normal; vB = normalMatrix;
        #ifdef USE_INSTANCING
          vRest += instanceMatrix[3].xyz * .37; vB = mat3(viewMatrix) * mat3(modelMatrix) * mat3(instanceMatrix);
        #endif
        if(uSway > 0.){ float s = aSurf.w * uSway; vec3 q = position; 
        #ifdef USE_INSTANCING
          q += instanceMatrix[3].xyz;
        #endif
          transformed.x += s * (sin(uTime*1.3 + q.x*.35 + q.z*.2) * .12 + sin(uTime*2.9 + q.z*1.1 + q.x) * .04); transformed.z += s * sin(uTime*1.1 + q.x*.5) * .07; }`)
      .replace('#include <skinnormal_vertex>', `#include <skinnormal_vertex>
        #ifdef USE_SKINNING
          vB = mat3(modelViewMatrix) * mat3(bindMatrixInverse * skinMatrix * bindMatrix);
        #endif`)
      .replace('#include <fog_vertex>', `vec4 cwp = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          cwp = instanceMatrix * cwp;
        #endif
        vWP = (modelMatrix * cwp).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG_HEAD)
      .replace('#include <color_fragment>', `
        if(uNear * uEye.w > .01){ vec3 q = vWP - cameraPosition, d = uEye.xyz - cameraPosition; float L = length(d), t = dot(q, d)/L, gr = fract(52.98*fract(dot(gl_FragCoord.xy, vec2(.0671,.00584)))); 
          float in1 = uEye.w - 1.; if(uSee > .5 && t < L - .75 + in1*.85 && t > 0. && vWP.y > uEye.y - .5 - in1*.12){ float rd = length(q - d/L*t)/t*L; float wide = (uEye.w - 1.)*9.; if(smoothstep(.75 + wide, 1.25 + wide*1.2, rd) <= gr) discard; }
          if(smoothstep(uNear*.6, uNear, length(q)) <= gr && vWP.y > uEye.y - .5) discard; }
        vec3 rp = vRest * uScale; float bo = uBoil > 0. ? floor(uTime * uBoil) : 0.; rp += vec3(fract(bo*.371), fract(bo*.713), fract(bo*.173)) * .9;
        vec3 rn = normalize(vRestN), bw = pow(abs(rn), vec3(4.)); bw /= bw.x + bw.y + bw.z;
        vec4 tx = texture2D(uDetail, rp.zy), ty = texture2D(uDetail, rp.xz), tz = texture2D(uDetail, rp.xy);
        cD = tx*bw.x + ty*bw.y + tz*bw.z;
        vec4 lo = texture2D(uDetail, rp.xz*.23 + rp.y*.11);
        vec3 base = vColor.rgb; base *= .72 + .56 * cD.a; base *= .82 + .36 * lo.a; base = mix(base, base*base*1.15, clamp((.52-cD.b)*2.4,0.,1.)*.7);
        // glaze: a crisp running edge out of a smooth field
        float ang = vRest.x*1.9 + vRest.z*2.3;
        float drip = (texture2D(uDetail, vec2(ang*.17, vRest.y*.012)).a - .5) * .9 + (texture2D(uDetail, vec2(ang*.5, .37)).b - .5) * .35;
        float gf = (vGlaze.a*2. - 1.) + drip * .55 * step(.002, vGlaze.a) + uGlz;
        cGl = vGlaze.a < .002 ? 0. : smoothstep(.0, .035, gf);
        float pool = smoothstep(.16, .0, gf) * cGl;
        vec3 gc = vGlaze.rgb; gc = mix(gc, gc*gc*.8, pool*.75); gc *= .86 + .28*lo.a; gc = mix(gc, gc*1.25+.03, smoothstep(.55,.8,cD.b)*.35);
        base = mix(base, gc, cGl);
        cInk = texture2D(uPat, vPat).r * step(.126, vPat.y); base = mix(base, uInk * (.75+.5*cD.a), cInk*.88);
        base = mix(base, base*vec3(1.45,.80,.52), uFired*(1.-cGl));
        // wet foot of everything that stands in the flood
        float wl = vWP.y + (lo.a-.5)*.5; float wet = uWet * smoothstep(.62, .12, wl); base *= 1. - .52*wet; base = mix(base, base*vec3(.75,.95,.8), wet*.6);
        float line = uWet * smoothstep(.05,.0,abs(wl-.60)) * .25; base = mix(base, vec3(.55,.58,.5), line*.5);
        cWin = vSurf.y; cEm = vSurf.z; cCr = 0.; cGd = 0.;
        if(uCrack > .001 || uGold > .001){ float cd = crackD(vRest*(uScale*2.9)); 
          cCr = smoothstep(.085*uCrack+.015,.0,cd) * smoothstep(0.,.12,uCrack) * step(1.-uCrack*1.05, lo.b*.6+cD.a*.5+.1); cGd = uGold * smoothstep(.03,.012,cd) * smoothstep(.36,.5,lo.b*.5+lo.a*.5) * (1.-cEm); }
        base = mix(base, vec3(.05,.02,.015), cCr); base = mix(base, vec3(1.,.62,.18), cGd);
        diffuseColor.rgb = base;
        if(uDissolve > 0.){ float dd = cD.b*.6 + cD.a*.4; if(dd < uDissolve*1.15 - .05) discard; }`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = mix(.92 - .22*cD.b, .2 + .18*cD.a, max(cGl, uFired > .5 ? 0. : 0.)); roughnessFactor = mix(roughnessFactor, .3, wet*.8); roughnessFactor = mix(roughnessFactor, .24, cGd); roughnessFactor = mix(roughnessFactor,.35,cInk*.5);`)
      .replace('#include <metalnessmap_fragment>', `float metalnessFactor = cGd*.45;`)
      .replace('#include <normal_fragment_maps>', `
        vec3 dn = vec3(0., tx.y-.5, tx.x-.5)*bw.x + vec3(ty.x-.5, 0., ty.y-.5)*bw.y + vec3(tz.x-.5, tz.y-.5, 0.)*bw.z;
        dn *= uBump * mix(1.5, .5, cGl);
        float rg = vSurf.x; if(rg > 0.){ float ry = vRest.y*21. + lo.a*5.; dn.y += rg * (cos(ry)*.36 + cos(ry*2.7+1.)*.16) * mix(1.,.45,cGl); }
        dn.y -= pool * .5;
        normal = normalize(normal + vB * dn);`)
      .replace('#include <emissivemap_fragment>', `
        float wd = distance(vWP.xz, uWarmC.xz), wob = (lo.a-.5)*5.; float warm = smoothstep(uWarmR, uWarmR-3., wd + wob); 
        float front = uWarmR > .1 ? exp(-abs(uWarmR - wd - wob)*.55) * smoothstep(90.,40.,uWarmR) : 0.;
        vec3 em = uWin * cWin * (warm*2.1 + .02) * (.72+.5*cD.a) * (1. + .1*sin(uTime*7.+vRest.x*3.)*sin(uTime*3.1+vRest.z));
        em += vec3(1.,.42,.1) * front * .55 * (.3+cD.b);
        em += vColor.rgb * cEm * 5.;
        em += vec3(1.,.35,.06) * cCr * (1.1+.5*sin(uTime*5.)) * uHeat;
        float rim = pow(1. - clamp(dot(normalize(normal), normalize(vViewPosition)), 0., 1.), 3.2);
        em += vec3(1.,.55,.12)*cGd*.4; em += uRim * rim * (.10 + .10*cGl) * (.6+.8*cD.b); em += vec3(1.,.4,.1)*rim*warm*.05;
        em += diffuseColor.rgb * vec3(.8,.92,1.15) * uFill; em = mix(em, vec3(1.6,1.35,1.05), uFlash);
        totalEmissiveRadiance += em;`)
      .replace('#include <fog_fragment>', `gl_FragColor.rgb = applyFog(gl_FragColor.rgb, vWP);`);
    if (o.patch) o.patch(s);
  };
  m.customProgramCacheKey = () => 'clay' + (o.key || '') + (o.sway ? 's' : '');
  return m;
}
