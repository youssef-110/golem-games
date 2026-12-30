// Sky painted in wet slip: brushed clouds, a thumbed moon. Also bakes the reflections for glaze.
import * as THREE from 'three';
import { G } from './clay.js';
export function makeSky(renderer) {
  const u = { ...{ uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uMoonC: { value: new THREE.Color(0xf3ead2) }, uMoonS: { value: .05 }, uCloud: { value: .6 }, uStars: { value: 1 } }, uTime: G.uTime, uMoonDir: G.uMoonDir, uDetail: G.uDetail };
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: u, vertexShader: `varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position,1.); gl_Position = p.xyww; }`,
    fragmentShader: `varying vec3 d; uniform vec3 uTop,uMid,uHor,uMoonC,uMoonDir; uniform float uMoonS,uCloud,uTime,uStars; uniform sampler2D uDetail;
    void main(){ vec3 v = normalize(d); float h = v.y; vec3 c = mix(uHor, uMid, smoothstep(-.02,.24,h)); c = mix(c, uTop, smoothstep(.18,.85,h));
      vec2 q = v.xz/(abs(h)+.32); vec2 w = vec2(texture2D(uDetail,q*.05+uTime*.0004).a, texture2D(uDetail,q*.05+.4).b)-.5;
      float cl = texture2D(uDetail, vec2(q.x*.07+q.y*.05, q.y*.24-q.x*.05)+w*.16+uTime*.0009).a*.62 + texture2D(uDetail, q*vec2(.2,.5)+w*.35).b*.38;
      float md = dot(v,uMoonDir); float cm = smoothstep(.42,.72,cl)*uCloud*smoothstep(-.02,.2,h);
      vec3 cc = mix(uMid*1.25, uMoonC*.42, pow(max(md,0.),6.)*.9); cc *= .8 + .5*texture2D(uDetail,q*1.4).b;
      vec2 g = v.xz/(h+.6)*42.; vec2 id = floor(g); float r = fract(sin(dot(id,vec2(41.3,289.1)))*43758.5); float st = smoothstep(.09,.0,length(fract(g)-.5-(vec2(fract(r*17.),fract(r*91.))-.5)*.6))*step(.93,r)*(.6+.4*sin(uTime*2.+r*90.));
      c += vec3(.9,.95,1.)*st*uStars*(1.-cm)*smoothstep(.05,.3,h);
      float ang = acos(clamp(md,-1.,1.)); vec3 mx = normalize(cross(uMoonDir,vec3(0.,1.,0.))), my = cross(mx,uMoonDir); vec2 mp = vec2(dot(v,mx),dot(v,my))/uMoonS;
      float disc = smoothstep(uMoonS,uMoonS*.965,ang); float ridge = texture2D(uDetail,mp*.16+.3).b; float whorl = sin(length(mp*vec2(1.1,.85)+vec2(.12,.2))*26.+ridge*9.);
      c = mix(c, cc, cm); c += uMoonC*(exp(-ang*9.)*.30+exp(-ang*30.)*.35);
      c = mix(c, uMoonC*(1.45+.16*whorl)*(.62+.75*ridge), disc*(1.-cm*.45));
      gl_FragColor = vec4(c,1.); }` });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), m); mesh.frustumCulled = false; mesh.renderOrder = -10; mesh.scale.setScalar(200);
  const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(); let rt;
  return { mesh, u, bake() { const k = new THREE.Mesh(mesh.geometry, m); k.scale.setScalar(50); es.add(k); rt?.dispose(); rt = pm.fromScene(es, 0, .1, 100); es.remove(k); return rt.texture; } };
}
