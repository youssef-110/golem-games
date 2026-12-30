// The golem's body: sculpted once, posed by hand every frame.
import * as THREE from 'three';
import { sculpt, instance } from '../gfx/sculpt.js';
import { Batch, M4, throwProfile, C } from '../gfx/build.js';
import { clayMaterial, G } from '../gfx/clay.js';
import { clamp, lerp, damp, TAU, smooth } from '../core/math.js';
const V3 = THREE.Vector3;
let model;
export function golemModel() {
  if (model) return model; const c = 0xa39a92, d = 0x8b817a, g = 0x2f7f8c;
  const P = [
    { b: 'hips', t: 'egg', p: [0, .36, 0], s: [.215, .19, .19], col: c }, { b: 'chest', t: 'egg', p: [0, .53, .0], s: [.2, .2, .175], k: .1, col: c, gf: .34 },
    { b: 'chest', t: 'egg', p: [0, .53, .165], s: [.085, .1, .03], op: 'cut', k: .03 },
    { b: 'head', t: 'egg', p: [0, .87, .01], s: [.262, .225, .24], k: .035, col: c, gf: .42, rings: .5 },
    { b: 'head', t: 'ring', p: [0, 1.06, 0], r: .12, r2: .032, k: .03, col: d, gf: .46 }, { b: 'head', t: 'egg', p: [0, 1.09, 0], s: [.1, .07, .1], op: 'cut', k: .02 },
    { b: 'head', t: 'egg', p: [0, .8, .235], s: [.035, .03, .03], k: .04, col: d }, // nose thumbed out
    { b: 'head', t: 'egg', p: [.1, .89, .235], s: [.052, .066, .07], op: 'cut', k: .025, col: 0x241a18 }, { b: 'head', t: 'egg', p: [-.1, .89, .235], s: [.052, .066, .07], op: 'cut', k: .025, col: 0x241a18 },
    { b: 'head', t: 'limb', p: [-.04, .735, .215], q: [.045, .74, .213], r: .012, op: 'cut', k: .015, col: 0x3a2a26 },
    { b: 'head', t: 'ring', p: [.262, .9, -.02], r: .05, r2: .02, rot: [0, 0, 1.57], k: .03, col: d }, { b: 'head', t: 'ring', p: [-.262, .9, -.02], r: .05, r2: .02, rot: [0, 0, 1.57], k: .03, col: d },
  ];
  for (const s of [1, -1]) { const n = s > 0 ? 'L' : 'R';
    P.push({ b: 'arm' + n, t: 'limb', p: [s * .2, .62, 0], q: [s * .3, .47, .01], r: .068, r2: .056, k: .05, col: c, gf: .3 }, { b: 'fore' + n, t: 'limb', p: [s * .3, .47, .01], q: [s * .335, .31, .03], r: .055, r2: .068, k: .03, col: c }, { b: 'hand' + n, t: 'egg', p: [s * .34, .235, .04], s: [.078, .092, .085], k: .03, col: d }, { b: 'hand' + n, t: 'limb', p: [s * .3, .24, .09], q: [s * .285, .2, .125], r: .03, k: .025, col: d },
      { b: 'leg' + n, t: 'limb', p: [s * .1, .3, 0], q: [s * .115, .12, 0], r: .088, r2: .082, k: .04, col: c }, { b: 'foot' + n, t: 'egg', p: [s * .12, .062, .035], s: [.095, .062, .13], k: .04, col: d }); }
  return model = sculpt({ vox: .0185, lumpy: .004, skin: .03, glaze: g, prims: P, bones: { root: [null, [0, 0, 0]], hips: ['root', [0, .34, 0]], chest: ['hips', [0, .45, 0]], head: ['chest', [0, .7, 0]], armL: ['chest', [.2, .62, 0]], foreL: ['armL', [.3, .47, .01]], handL: ['foreL', [.335, .3, .03]], armR: ['chest', [-.2, .62, 0]], foreR: ['armR', [-.3, .47, .01]], handR: ['foreR', [-.335, .3, .03]], legL: ['hips', [.1, .3, 0]], footL: ['legL', [.115, .09, 0]], legR: ['hips', [-.1, .3, 0]], footR: ['legR', [-.115, .09, 0]] } });
}
function whorlTex() { const S = 128, d = new Uint8Array(S * S * 4); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = (x / S - .5) * 2, v = (y / S - .5) * 2, r = Math.hypot(u * 1.05, v * .85), rr = Math.hypot(u * 1.2 + .05, v * .85 + .22 + u * u * .35); const e = smooth(.92, .7, r), l = Math.sin(rr * 30 + Math.sin(v * 4 + u * 2) * .9); const a = e * smooth(-.15, .5, l); d.set([255, 255, 255, a * 255], (y * S + x) * 4); } const t = new THREE.DataTexture(d, S, S); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; }
export const whorl = () => whorlTex.t || (whorlTex.t = whorlTex());
export function markMesh(size, col = 0xff8a30) { const m = new THREE.MeshBasicMaterial({ map: whorl(), color: new THREE.Color(col).multiplyScalar(2.6), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); m.userData.c = new THREE.Color(col); return new THREE.Mesh(new THREE.PlaneGeometry(size, size * 1.2), m); }

const single = fn => { const b = new Batch(1e6), g = new THREE.Group(); fn(b); const mt = { clay: clayMaterial({ scale: 1.4 }), two: clayMaterial({ side: THREE.DoubleSide, scale: 1.4 }) }; mt.soft = mt.two; const r = b.build(g, mt); for (const m of r.children) m.matrixAutoUpdate = true; r.removeFromParent(); return r; };
export function hatMesh(s = 1) { return single(b => { b.lathe(throwProfile([[.56, 0], [.6, .012], [.42, .07], [.27, .12], [.245, .27], [.2, .37], [.08, .4], [0, .39]], 24), { m: M4(0, 0, 0, 0, s), col: 0x8a6a3e, col2: 0x6b4f2e, rings: 1, wob: .03, kind: 'two' }); b.lathe([[.275, .12], [.262, .17], [.258, .2]], { m: M4(0, 0, 0, 0, s), col: 0x2f5f8a, kind: 'two', wob: .01 }); }); }
export function pokerMesh() { return single(b => { b.tube([[0, -.34, 0], [0, .2, .01], [.005, .72, 0]], t => .021 + .006 * Math.sin(t * 9), { col: 0x3a3634, seg: 7, n: 12, wob: .006 }); b.tube([[0, .72, 0], [0, .84, .01], [.09, .9, .015], [.15, .82, .01]], t => .03 * (1 - t * .5), { col: 0x5a3a2c, seg: 7, n: 10, wob: .004 }); b.lump([.036, .036, .036], { m: M4(0, -.36, 0), col: 0x8a5a3a, detail: 2 }); b.tube([[0, -.2, 0], [0, -.02, 0]], .031, { col: 0x9c7a4d, seg: 7, n: 4, rings: 1 }); }); }

const POSE = { hips: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], armL: [0, 0, 0], foreL: [0, 0, 0], handL: [0, 0, 0], armR: [0, 0, 0], foreR: [0, 0, 0], handR: [0, 0, 0], legL: [0, 0, 0], footL: [0, 0, 0], legR: [0, 0, 0], footR: [0, 0, 0] };
export class GolemRig {
  constructor(scene, o = {}) {
    this.r = instance(golemModel(), o); this.g = this.r.group; scene.add(this.g); this.u = this.r.u; const b = this.b = this.r.b; this.pose = JSON.parse(JSON.stringify(POSE)); this.y = 0; this.sq = 1; this.sqv = 0; this.ph = 0; this.t = Math.random() * 9;
    this.eyes = [1, -1].map(s => { const m = new THREE.Mesh(new THREE.SphereGeometry(.036, 12, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 1.5, .42) })); m.position.set(s * .1, .19, .196); b.head.add(m); return m; });
    this.mark = markMesh(.13); this.mark.position.set(0, .085, .172); b.chest.add(this.mark);
    // sprout that grew while he waited
    const S = this.sprout = new THREE.Group(); S.position.set(.02, .33, 0); b.head.add(S); this.leafs = single(q => { q.tube([[0, 0, 0], [.012, .07, 0], [0, .15, .01]], t => .011 - t * .004, { col: 0x5f8a45, seg: 5, n: 6, wob: 0 }); for (const s of [1, -1]) q.lump([.062, .008, .03], { m: M4(s * .055, .155 + s * .012, 0, s * .3, 1, 0, s * .5), col: s > 0 ? 0x7fb052 : 0x6a9c48, detail: 2, am: .1, wob: 0 }); }); S.add(this.leafs);
    this.flower = single(q => { for (let i = 0; i < 6; i++) q.lump([.036, .01, .02], { m: M4(Math.cos(i * 1.047) * .035, .185, Math.sin(i * 1.047) * .035, -i * 1.047, 1, 0, .4), col: 0xf3e6d0, detail: 1, wob: 0 }); q.lump(.018, { m: M4(0, .19, 0), col: 0xe8a23a, detail: 1, wob: 0 }); }); S.add(this.flower); this.flower.visible = false;
    // the potter's cloth
    this.scarf = single(q => { const p = []; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; p.push([Math.cos(a) * .165, .0 + Math.sin(a) * -.02, Math.sin(a) * .155]); } q.tube(p, .036, { closed: true, col: 0x2f5f8a, n: 26, seg: 7, wob: .012 }); }); this.scarf.position.set(0, .235, .005); b.chest.add(this.scarf);
    this.tail = []; const tg = new THREE.PlaneGeometry(.1, .4, 2, 6); tg.translate(0, -.2, 0); for (const [k, c, f] of [['color', 3, i => [.03, .115, .25][i % 3]], ['aGlaze', 4, () => 0], ['aSurf', 4, () => 0], ['aPat', 2, () => 0]]) tg.setAttribute(k, new THREE.BufferAttribute(new Float32Array(tg.attributes.position.count * c).map((_, i) => f(i)), c)); this.tailM = new THREE.Mesh(tg, clayMaterial({ side: THREE.DoubleSide, scale: 1.5, key: 'tl' })); this.tailM.frustumCulled = false; this.tailM.castShadow = true; scene.add(this.tailM); this.tp = Array.from({ length: 7 }, () => new V3()); this.tv = Array.from({ length: 7 }, () => new V3()); this.tInit = true;
    this.poker = pokerMesh(); this.poker.position.set(0, -.06, .02); this.poker.rotation.set(1.35, 0, 0); b.handR.add(this.poker); this.tipM = new THREE.Mesh(new THREE.SphereGeometry(.045, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.1, .2) })); this.tipM.position.set(.09, .88, .012); this.tipM.scale.set(1.2, .8, .8); this.poker.add(this.tipM);
    this.hat = hatMesh(1); this.hat.position.set(0, .27, 0); this.hat.rotation.set(-.12, 0, .06); this.hat.scale.setScalar(.82); b.head.add(this.hat); this.hat.visible = false; this.u.uFill.value = .13; this.stage(0);
  }
  stage(n) { const u = this.u; u.uFired.value = n >= 1 ? .92 : 0; u.uGlz.value = n >= 2 ? .42 : -1; u.uGold.value = n >= 3 ? 1 : 0; this.st = n; this.flower.visible = this.hat.visible = false; this.sprout.visible = true; }
  tip(v) { return this.poker.localToWorld(v.set(.09, .92, 0)); }
  mid(v) { return this.poker.localToWorld(v.set(0, .25, 0)); }
  // set target pose; everything eases toward it
  set(n, x, y, z) { const p = this.pose[n]; p[0] = x; p[1] = y; p[2] = z; }
  squash(v) { this.sqv += v; }
  apply(dt, k = 18) {
    this.t += dt; const e = 1 - Math.exp(-k * dt), b = this.b; for (const n in this.pose) { const p = this.pose[n], r = b[n].rotation; r.x += (p[0] - r.x) * e; r.y += (p[1] - r.y) * e; r.z += (p[2] - r.z) * e; }
    b.root.position.y += (this.y - b.root.position.y) * (1 - Math.exp(-26 * dt)); this.sqv += (1 - this.sq) * 320 * dt; this.sqv *= Math.exp(-13 * dt); this.sq = clamp(this.sq + this.sqv * dt, .6, 1.4); const s = this.sq, w = 1 / Math.sqrt(s); b.root.scale.set(w, s, w);
    const bl = (this.t % 3.7) < .13 || (this.t % 9.1) < .1 ? .12 : 1; for (const y of this.eyes) { const q = y.scale.y = damp(y.scale.y, bl * (this.eyeOpen ?? 1), 40, dt), k = .04 + q; y.material.color.setRGB(2.5 * k, 1.12 * k, .32 * k); }
    this.sprout.rotation.z = Math.sin(this.t * 2.2) * .12 - b.chest.rotation.z; this.sprout.rotation.x = Math.sin(this.t * 1.7) * .08 + (1 - s) * 2;
  }
  cloth(dt, vx = 0, vz = 0) { // little chain hanging from the neck
    this.g.updateMatrixWorld(true); const a = this.b.chest.localToWorld(new V3(-.08, .22, -.17)), P = this.tp, L = .066; if (this.tInit || P[0].distanceTo(a) > 1.5) { P.forEach((p, i) => p.set(a.x, a.y - i * L, a.z)); this.tInit = false; } P[0].copy(a); const back = this.g.localToWorld(new V3(0, 0, -1)).sub(this.g.position); const t = G.uTime.value;
    for (let i = 1; i < 7; i++) { const p = P[i], v = this.tv[i]; v.y -= 9 * dt; v.x += (back.x * 1.6 + Math.sin(t * 3 + i) * .8) * dt; v.z += (back.z * 1.6 + Math.cos(t * 2.4 + i) * .8) * dt; v.multiplyScalar(Math.exp(-5 * dt)); const ox = p.x, oy = p.y, oz = p.z; p.addScaledVector(v, dt); const d = p.clone().sub(P[i - 1]); d.setLength(L); p.copy(P[i - 1]).add(d); const c = this.b.chest.localToWorld(new V3(0, .02, 0)), q = p.clone().sub(c); if (q.length() < .23) p.copy(c).add(q.setLength(.23)); if (dt > 0) v.set((p.x - ox) / dt, (p.y - oy) / dt, (p.z - oz) / dt).clampLength(0, 7); }
    const g = this.tailM.geometry, pa = g.attributes.position; const side = this.g.localToWorld(new V3(1, 0, 0)).sub(this.g.position).normalize(); for (let j = 0; j < 7; j++) for (let i = 0; i < 3; i++) pa.setXYZ(j * 3 + i, P[j].x + side.x * (i - 1) * (.05 + j * .007), P[j].y, P[j].z + side.z * (i - 1) * (.05 + j * .007)); pa.needsUpdate = true; g.computeVertexNormals();
  }
  walkPose(sp, dt, o = {}) { // sp 0..1.2 ; legs from distance travelled
    const S = Math.sin(this.ph), Cc = Math.cos(this.ph), a = Math.min(1, sp) * .95, t = this.t, idle = 1 - Math.min(1, sp * 3);
    this.set('legL', -S * a, 0, 0); this.set('legR', S * a, 0, 0); this.set('footL', Math.max(0, -Cc) * .5 * a + S * a * .5, 0, 0); this.set('footR', Math.max(0, Cc) * .5 * a - S * a * .5, 0, 0);
    this.y = Math.abs(Cc) * .045 * a + idle * Math.sin(t * 2) * .006; this.set('hips', .04 * a, S * .14 * a, Cc * .07 * a); this.set('chest', .1 * a + idle * Math.sin(t * 2) * .02, -S * .24 * a + (o.look || 0) * .3, -Cc * .05 * a); this.set('head', -.06 * a + idle * Math.sin(t * .9) * .05, S * .1 * a + (o.look || 0) * .7 + idle * Math.sin(t * .43) * .25, Cc * .06 * a);
    this.set('armL', S * .85 * a - .05, 0, .16 + idle * Math.sin(t * 2) * .03); this.set('foreL', -.35 - a * .5, 0, 0); this.set('handL', 0, 0, 0);
    this.set('armR', -S * .45 * a - .28, 0, -.2); this.set('foreR', -.75 - a * .15, 0, 0); this.set('handR', .1, 0, 0);
  }
  dispose() { this.g.removeFromParent(); this.tailM.removeFromParent(); this.r.dispose(); }
}
