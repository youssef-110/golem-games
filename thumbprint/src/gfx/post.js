// The lens: soft contact shadows, glow, miniature blur, colour. One place for the whole picture.
import * as THREE from 'three';
const V = `varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const mk = (frag, u) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: 'varying vec2 v;\n' + frag, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false });
const U = x => ({ value: x });
export class Post {
  constructor(r) {
    this.r = r; this.scene = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.scene.add(this.q);
    this.ao = mk(`uniform sampler2D tD; uniform vec2 px; uniform mat4 iP; uniform vec2 pr; uniform float near, far;
      float Z(vec2 u){ float d = texture2D(tD,u).x*2.-1.; return 2.*near*far/(far+near-d*(far-near)); }
      vec3 P(vec2 u){ float z = Z(u); return vec3((u*2.-1.)/pr*z, -z); }
      void main(){ vec3 p = P(v); float z = -p.z; if(z > 60.){ gl_FragColor = vec4(1.); return; }
        vec3 a = P(v+vec2(px.x,0.))-p, b = p-P(v-vec2(px.x,0.)), c = P(v+vec2(0.,px.y))-p, d = p-P(v-vec2(0.,px.y));
        vec3 n = normalize(cross(abs(a.z)<abs(b.z)?a:b, abs(c.z)<abs(d.z)?c:d));
        float R = .55, rs = min(R*pr.y/z*.5, .12), o = 0.; float an = fract(52.98*fract(dot(gl_FragCoord.xy, vec2(.0671,.00584))))*6.283;
        for(int i=0;i<12;i++){ float t = (float(i)+.5)/12.; float g = an + float(i)*2.4; vec2 u = v + vec2(cos(g)*pr.x/pr.y, sin(g))*rs*sqrt(t); vec3 s = P(u)-p; float l = length(s); o += max(dot(n,s)/max(l,.001)-.12, 0.) * smoothstep(R*1.6, R*.3, l); }
        gl_FragColor = vec4(vec3(clamp(1.-o/12.*2.6,0.,1.)), 1.); }`, { tD: U(null), px: U(new THREE.Vector2()), pr: U(new THREE.Vector2()), iP: U(new THREE.Matrix4()), near: U(.1), far: U(300) });
    this.blur4 = mk(`uniform sampler2D t; uniform vec2 px; void main(){ float s=0.; for(int x=-2;x<2;x++) for(int y=-2;y<2;y++) s += texture2D(t, v+(vec2(x,y)+.5)*px).r; gl_FragColor = vec4(s/16.); }`, { t: U(null), px: U(new THREE.Vector2()) });
    this.down = mk(`uniform sampler2D t; uniform vec2 px; uniform float th; void main(){ vec3 c = texture2D(t,v).rgb*4.; c += texture2D(t,v+px*vec2(-1.,-1.)).rgb+texture2D(t,v+px*vec2(1.,-1.)).rgb+texture2D(t,v+px*vec2(-1.,1.)).rgb+texture2D(t,v+px).rgb; c/=8.; c = clamp(c, vec3(0.), vec3(12.)); if(!(c.r+c.g+c.b >= 0.)) c = vec3(0.); if(th>0.){ float l = max(c.r,max(c.g,c.b)); c *= smoothstep(th*.6, th*1.6, l); } gl_FragColor = vec4(c,1.); }`, { t: U(null), px: U(new THREE.Vector2()), th: U(0) });
    this.up = mk(`uniform sampler2D t; uniform vec2 px; void main(){ vec3 c = texture2D(t,v+px*vec2(-1.,0.)).rgb*2.+texture2D(t,v+px*vec2(1.,0.)).rgb*2.+texture2D(t,v+px*vec2(0.,1.)).rgb*2.+texture2D(t,v+px*vec2(0.,-1.)).rgb*2.+texture2D(t,v+px*vec2(-1.,-1.)).rgb+texture2D(t,v+px*vec2(1.,-1.)).rgb+texture2D(t,v+px*vec2(-1.,1.)).rgb+texture2D(t,v+px).rgb; gl_FragColor = vec4(c/12.,1.); }`, { t: U(null), px: U(new THREE.Vector2()) });
    this.up.blending = THREE.AdditiveBlending; this.up.transparent = true;
    this.u = { t: U(null), tB: U(null), tH: U(null), tA: U(null), tD: U(null), near: U(.1), far: U(300), px: U(new THREE.Vector2()), time: U(0), focus: U(6), dof: U(1), bloom: U(.55), exposure: U(1.0), sat: U(1.08), lift: U(new THREE.Color(.012, .02, .035)), tint: U(new THREE.Color(1, 1, 1)), vig: U(.85), hurt: U(0), fade: U(0), fadeC: U(new THREE.Color(0, 0, 0)), pulse: U(0), low: U(0) };
    this.comp = mk(`uniform sampler2D t, tB, tH, tA, tD; uniform float near, far, time, focus, dof, bloom, exposure, sat, vig, hurt, fade, pulse, low; uniform vec2 px; uniform vec3 lift, tint, fadeC;
      float Z(vec2 u){ float d = texture2D(tD,u).x*2.-1.; return 2.*near*far/(far+near-d*(far-near)); }
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+time*7.)*43758.5); }
      void main(){ vec2 c = v-.5; float r2 = dot(c,c); vec2 uv = v + c*pulse*(.04-r2*.12);
        float z = Z(uv); float coc = clamp(abs(z-focus)-focus*.35, 0., 60.); coc = z < focus ? coc*.5 : coc*.055; coc = min(coc, 1.) * dof; coc *= smoothstep(.0,.05,coc);
        vec3 col = texture2D(t,uv).rgb;
        if(coc > .02){ vec3 s = col; float w = 1.; for(int i=0;i<16;i++){ float a = float(i)*2.4, q = sqrt((float(i)+.5)/16.); vec2 o = vec2(cos(a),sin(a))*q*coc*5.5; vec2 uu = uv+o*px; float zz = Z(uu); float k = zz > z-1.5 || zz < focus*.6 ? 1. : .06; vec3 cc = min(texture2D(t,uu).rgb, vec3(4.)); s += cc*k; w += k; } col = s/w; }
        float ao = texture2D(tA, uv).r; col *= mix(1., ao, exp(-z*.028)*.95);
        vec3 b = texture2D(tB,uv).rgb; col += b*bloom;
        col *= exposure*tint; col = aces(col*1.05);
        float l = dot(col, vec3(.25,.65,.1)); col = mix(vec3(l), col, sat*(1.-low*.55)); col = col*(1.-lift)+lift*(1.-l);
        col = mix(col, col*vec3(.86,.98,1.14), (1.-smoothstep(.0,.45,l))*.55); // cool shadows
        col *= 1. - vig*smoothstep(.12,.62,r2)*1.05; 
        col = mix(col, vec3(.55,.06,.03), hurt*smoothstep(.06,.5,r2)*.85); col *= 1.-low*.35*smoothstep(.1,.5,r2);
        col = pow(col, vec3(1./2.2)); col += (h(gl_FragCoord.xy)-.5)*.022;
        gl_FragColor = vec4(mix(col, fadeC, fade), 1.); }`, this.u);
  }
  size(w, h) {
    for (const k of ['main', 'aoT', 'aoB', 'dofT']) this[k]?.dispose(); this.mips?.forEach(m => m.dispose());
    const T = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: THREE.HalfFloatType, depthBuffer: false, ...o });
    this.main = T(w, h, { depthBuffer: true, samples: this.samples ?? 2, ...(this.slim !== false ? { format: THREE.RGBFormat, type: THREE.UnsignedInt101111Type } : {}) }); this.main.depthTexture = new THREE.DepthTexture(w, h); this.main.depthTexture.type = THREE.UnsignedIntType;
    this.aoT = T(w / 2, h / 2, { type: THREE.UnsignedByteType }); this.aoB = T(w / 2, h / 2, { type: THREE.UnsignedByteType }); this.mips = [2, 4, 8, 16, 32, 64].map(k => T(w / k, h / k)); this.w = w; this.h = h; this.u.px.value.set(1 / w, 1 / h);
  }
  pass(m, target) { this.q.material = m; this.r.setRenderTarget(target); this.r.render(this.scene, this.cam); }
  render(scene, cam) {
    const r = this.r, d = this.main.depthTexture; r.setRenderTarget(this.main); if (this.preclear) r.clear(); r.render(scene, cam); const calls = r.info.render.calls, tris = r.info.render.triangles; r.autoClear = false; const sm = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    const a = this.ao.uniforms, P = cam.projectionMatrix.elements; a.tD.value = d; a.px.value.set(2 / this.w, 2 / this.h); a.pr.value.set(P[0], P[5]); a.near.value = this.u.near.value = cam.near; a.far.value = this.u.far.value = cam.far; this.pass(this.ao, this.aoT);
    this.blur4.uniforms.t.value = this.aoT.texture; this.blur4.uniforms.px.value.set(2 / this.w, 2 / this.h); this.pass(this.blur4, this.aoB);
    let src = this.main.texture; this.mips.forEach((m, i) => { const u = this.down.uniforms; u.t.value = src; u.px.value.set(.5 / m.width, .5 / m.height); u.th.value = i ? 0 : .95; this.pass(this.down, m); src = m.texture; });
    for (let i = this.mips.length - 1; i > 0; i--) { this.up.uniforms.t.value = this.mips[i].texture; this.up.uniforms.px.value.set(1 / this.mips[i].width, 1 / this.mips[i].height); this.pass(this.up, this.mips[i - 1]); }
    const u = this.u; u.t.value = this.main.texture; u.tB.value = this.mips[0].texture; u.tA.value = this.aoB.texture; u.tD.value = d; this.pass(this.comp, null); r.autoClear = true; r.shadowMap.autoUpdate = sm; this.stats = { calls, tris };
  }
}
