// The flood: mirrored town, painted foam lines, ripples from everything that moves in it.
import * as THREE from 'three';
import { G, FOG_GLSL } from './clay.js';
export function makeWater(o) { // { heightTex, size, center, col, deep, foam }
  const RT = new THREE.WebGLRenderTarget(640, 360, { type: THREE.HalfFloatType, samples: 0 });
  const u = { tR: { value: RT.texture }, tH: { value: o.heightTex }, uSize: { value: o.size }, uCen: { value: new THREE.Vector2(...(o.center || [0, 0])) }, mR: { value: new THREE.Matrix4() }, uCol: { value: new THREE.Color(o.col ?? 0x16404a) }, uDeep: { value: new THREE.Color(o.deep ?? 0x071a24) }, uFoam: { value: new THREE.Color(o.foam ?? 0x9fc4bd) }, uMoonC: { value: new THREE.Color(o.moon ?? 0xf3ead2) }, uGlow: { value: new THREE.Color(o.glow ?? 0) }, rip: { value: Array.from({ length: 12 }, () => new THREE.Vector4(0, 0, -99, 0)) } };
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: true, uniforms: Object.assign(u, G), vertexShader: `uniform mat4 mR; varying vec4 vR; varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vR = mR*w; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `varying vec4 vR; varying vec3 vW; uniform sampler2D tR,tH,uDetail; uniform float uSize,uTime,uWarmR; uniform vec2 uCen; uniform vec3 uCol,uDeep,uFoam,uMoonC,uGlow,uWarmC; uniform vec4 rip[12]; ${FOG_GLSL}
    void main(){ vec2 p = vW.xz; float gh = texture2D(tH,(p-uCen)/uSize+.5).r; float dep = -gh;
      vec4 a = texture2D(uDetail,p*.09+vec2(uTime*.012,uTime*.007)), b = texture2D(uDetail,p*.21-vec2(uTime*.017,-uTime*.011)); vec2 n = (a.xy+b.xy-1.)*.55;
      float rf = 0.; for(int i=0;i<12;i++){ float t = uTime-rip[i].z; if(t<0.||t>2.6) continue; vec2 q = p-rip[i].xy; float d = length(q), R = t*1.5; float w = exp(-abs(d-R)*5.)*(1.-t/2.6)*rip[i].w; n += normalize(q+.001)*sin((d-R)*13.)*w*.5; rf += w*smoothstep(.3,1.,sin((d-R)*13.+1.5)); }
      vec3 V = normalize(cameraPosition-vW); vec3 N = normalize(vec3(n.x,1.,n.y)); float F = .06+.94*pow(1.-max(dot(V,N),0.),4.);
      vec2 uv = vR.xy/vR.w + n*.075; vec3 r = texture2D(tR,uv).rgb; 
      vec3 body = mix(uCol,uDeep,smoothstep(.0,1.3,dep)); body += uGlow*(.35+.65*a.a)*smoothstep(.0,.7,dep);
      vec3 c = mix(body, r, clamp(F*1.25+.10,0.,1.));
      vec3 H = normalize(V+uMoonDir); float sp = pow(max(dot(N,H),0.),300.)*1.5; c += uMoonC*sp; c = min(c, vec3(1.7));
      float wv = b.a*.32+a.a*.2; float sh = dep + (wv-.26)*.55; float l1 = smoothstep(.055,.02,abs(sh-.07-.035*sin(uTime*.7))), l2 = smoothstep(.035,.01,abs(sh-.26-.04*sin(uTime*.6+1.))), l3 = smoothstep(.022,.006,abs(sh-.47-.04*sin(uTime*.5+2.)));
      float brk = smoothstep(.35,.62,texture2D(uDetail,p*.33).a); c = mix(c, uFoam*.62, clamp(l1*.75+l2*.42*brk+l3*.26*brk+rf*.5,0.,.85));
      float al = smoothstep(-.02,.12,dep)*.55+smoothstep(.1,.7,dep)*.43; al = max(al, rf*.4);
      c = applyFog(c,vW); gl_FragColor = vec4(c, clamp(al+F*.3,0.,1.)); }` });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(260, 260).rotateX(-Math.PI / 2), m); mesh.position.set(o.center?.[0] || 0, 0, o.center?.[1] || 0); mesh.renderOrder = 2;
  const cam = new THREE.PerspectiveCamera(), pl = new THREE.Plane(), cp = new THREE.Vector4(), q = new THREE.Vector4(), look = new THREE.Vector3(), tgt = new THREE.Vector3(); let ri = 0;
  return {
    mesh, u, m, ripple(x, z, s = 1) { u.rip.value[ri].set(x, z, G.uTime.value, s); ri = (ri + 1) % 12; },
    reflect(r, scene, c, hide) {
      c.updateMatrixWorld(); cam.position.setFromMatrixPosition(c.matrixWorld); c.getWorldDirection(look); tgt.copy(cam.position).add(look); cam.position.y *= -1; tgt.y *= -1; cam.up.set(0, 1, 0); cam.up.set(0, 1, 0); cam.lookAt(tgt); cam.projectionMatrix.copy(c.projectionMatrix); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
      u.mR.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      pl.set(new THREE.Vector3(0, 1, 0), .03).applyMatrix4(cam.matrixWorldInverse); cp.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const e = cam.projectionMatrix.elements; q.set((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(q)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w;
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); mesh.visible = false; for (const h of hide) h.visible = false; const s = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setRenderTarget(RT); r.clear(); r.render(scene, cam); r.shadowMap.autoUpdate = s; mesh.visible = true; for (const h of hide) h.visible = true;
    }, dispose() { RT.dispose(); m.dispose(); mesh.geometry.dispose(); },
  };
}
