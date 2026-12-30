// The golem: how he is modelled and how he moves. The jug-handle ear, the chimney with the ember, the potter's blue rag.
import * as THREE from 'three';
import { clay, U } from './gfx.js';
import { sculpt, Rig, boneIndex } from './sculpt.js';
import { torus, dress, mat4, merge, mk } from './geo.js';
import { clamp, lerp, damp, smooth, TAU, hex, easeOut, noise3 } from './core.js';
export const BLUE = hex(0x2f55b0);
const S = s => [-s, s];
export const BONES = [['root', null, [0, 0, 0]], ['hips', 'root', [0, .36, 0]], ['spine', 'hips', [0, .46, 0]], ['head', 'spine', [0, .74, 0]],
['armL', 'spine', [.25, .64, 0]], ['foreL', 'armL', [.37, .48, 0]], ['handL', 'foreL', [.43, .33, .02]], ['armR', 'spine', [-.25, .64, 0]], ['foreR', 'armR', [-.37, .48, 0]], ['handR', 'foreR', [-.43, .33, .02]],
['legL', 'hips', [.13, .34, 0]], ['shinL', 'legL', [.14, .19, 0]], ['footL', 'shinL', [.145, .06, 0]], ['legR', 'hips', [-.13, .34, 0]], ['shinR', 'legR', [-.14, .19, 0]], ['footR', 'shinR', [-.145, .06, 0]]];
export function golemPrims() {
  const B = boneIndex(BONES), c = [.60, .50, .42], d = [.50, .41, .34], dk = [.05, .03, .025], P = [];
  P.push({ t: 'e', c: [0, .53, 0], r: [.265, .22, .215], col: c, bone: B.spine, k: .1 }, { t: 'e', c: [0, .4, .015], r: [.255, .17, .22], col: d, bone: B.hips, k: .1 });
  P.push({ t: 'c', a: [0, .7, 0], b: [0, .78, 0], ra: .13, col: d, bone: B.spine, k: .06 });
  P.push({ t: 'e', c: [0, .93, .005], r: [.262, .215, .24], col: c, bone: B.head, k: .05 }, { t: 'e', c: [0, .85, .03], r: [.235, .13, .21], col: c, bone: B.head, k: .08 });
  P.push({ t: 'o', c: [0, 1.16, -.02], R: .083, r: .036, col: d, bone: B.head, k: .05 }, { t: 'c', a: [0, 1.09, -.02], b: [0, 1.15, -.02], ra: .095, col: c, bone: B.head, k: .05 }, { t: 'c', a: [0, 1.12, -.02], b: [0, 1.25, -.02], ra: .058, sub: 1, col: [.12, .05, .03], bone: B.head, k: .02 });
  P.push({ t: 'o', c: [-.275, .945, -.01], R: .105, r: .034, rot: [Math.PI / 2, 0, 0], col: d, bone: B.head, k: .04 }); // handle
  P.push({ t: 'e', c: [.262, 1.01, -.01], r: [.04, .036, .038], col: d, bone: B.head, k: .035 }, { t: 'e', c: [.262, .87, -.01], r: [.036, .032, .036], col: d, bone: B.head, k: .03 }); // where the other handle broke off
  for (const s of S(1)) {
    const L = s > 0 ? 'L' : 'R', a = B['arm' + L], f = B['fore' + L], h = B['hand' + L], l = B['leg' + L], n = B['shin' + L], ft = B['foot' + L];
    P.push({ t: 'c', a: [s * .22, .635, 0], b: [s * .36, .49, 0], ra: .088, rb: .072, col: c, bone: a, k: .07 }, { t: 'c', a: [s * .37, .48, 0], b: [s * .43, .35, .015], ra: .073, rb: .088, col: d, bone: f, k: .05 });
    P.push({ t: 'e', c: [s * .445, .255, .03], r: [.098, .125, .112], col: c, bone: h, k: .05 }, { t: 'c', a: [s * .39, .3, .1], b: [s * .375, .22, .135], ra: .042, rb: .036, col: c, bone: h, k: .03 });
    for (const z of [-.028, .03, .088]) P.push({ t: 'c', a: [s * .56, .27, z], b: [s * .47, .125, z], ra: .011, sub: 1, col: dk, bone: h, k: .022 });
    P.push({ t: 'c', a: [s * .13, .34, 0], b: [s * .14, .19, .005], ra: .108, rb: .09, col: d, bone: l, k: .06 }, { t: 'c', a: [s * .14, .19, .005], b: [s * .145, .08, 0], ra: .09, rb: .092, col: c, bone: n, k: .05 });
    P.push({ t: 'e', c: [s * .15, .06, .045], r: [.108, .07, .145], col: d, bone: ft, k: .05 }, { t: 'b', c: [s * .15, -.05, .04], r: [.2, .05, .25], e: .01, sub: 1, bone: ft, k: .02 });
    P.push({ t: 'e', c: [s * .098, .935, .25], r: [.050, .066, .075], sub: 1, col: dk, bone: B.head, k: .022 }, { t: 'e', c: [s * .096, .93, .192], r: [.030, .040, .022], col: [1, .40, .07], e: 2.6, bone: B.head, k: .004, w: 6, cs: 90 });
  }
  P.push({ t: 'c', a: [-.036, .826, .262], b: [.03, .82, .262], ra: .013, sub: 1, col: dk, bone: B.head, k: .015 });
  P.push({ t: 'e', c: [.004, 1.055, .218], r: [.042, .056, .026], rot: [-.55, 0, .25], sub: 1, col: [.3, .17, .11], bone: B.head, k: .02 }); // the potter's thumb
  P.push({ t: 'c', a: [-.1, .55, .24], b: [.06, .43, .26], ra: .009, sub: 1, col: d, bone: B.spine, k: .02 }, { t: 'e', c: [.1, .36, .24], r: [.03, .04, .02], sub: 1, col: d, bone: B.hips, k: .03 });
  return P;
}
let geoC = null, figC = null;
export const golemGeo = () => geoC || (geoC = sculpt(golemPrims(), { res: .0185, bones: BONES.length, rough: .006, rf: 11 }));
export const figureGeo = () => figC || (figC = sculpt(golemPrims(), { res: .04, bones: 1, rough: .012 })); // the unfinished ones on the shelf

// stages: what the fire has made of him
const LOOK = [
  { tint: [1.05, 1.02, 1.06], wet: .85, glaze: 0, gold: 0, warm: .02 },
  { tint: [1.75, .92, .58], wet: .0, glaze: 0, gold: 0, warm: .05 },
  { tint: [1.5, .95, .66], wet: 0, glaze: .82, gold: 0, warm: .05 },
  { tint: [.62, .47, .44], wet: 0, glaze: .66, gold: 1, warm: .04 }];
const E = new THREE.Euler(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), V2 = new THREE.Vector3();
const L1 = .15, L2 = .13;
export class Golem {
  constructor(scene, scale = 1.22) {
    this.mat = clay({ dynamic: true, tri: 1.15, rim: .55, bump: .9 }); this.u = this.mat.userData.u; this.u.uNear.value.set(.3, .9); this.rig = new Rig(BONES, golemGeo(), this.mat); this.g = new THREE.Group(); this.g.add(this.rig.mesh); this.g.scale.setScalar(scale); this.scale = scale; scene.add(this.g); this.scene = scene;
    this.phase = 0; this.t = 0; this.cur = {}; this.squash = 0; this.sqv = 0; this.lean = 0; this.look = [0, 0]; this.stage = 0; this.ball = 0; this.handS = [1, 1]; this.wake = 1; this.blinkT = 2; this.sit = 0; this.w = 0; this.setStage(0);
    this.mkScarf();
  }
  setStage(s) { this.stage = s; const L = LOOK[s], u = this.u; u.uTintC.value.setRGB(...L.tint); u.uWetC.value = L.wet; u.uGlaze.value = L.glaze; u.uGold.value = L.gold; u.uWarm.value = L.warm; u.uGlazeC.value.setRGB(...(s === 3 ? [.075, .13, .30] : [.22, .62, .52])); this.warm0 = L.warm; }
  mkScarf() {
    this.sm = clay({ dynamic: true, tri: 3, rim: .4, side: THREE.DoubleSide }); const ring = merge([[dress(torus(.155, .047, 8, 22), { col: BLUE }), mat4(0, .735, .0, Math.PI / 2 + .12, 0, 0, 1, 1.05, 1)], [dress(torus(.05, .035, 6, 10), { col: BLUE }), mat4(.07, .715, -.16, .3, .5, 0, 1)]]);
    this.ring = new THREE.Mesh(ring, this.sm); this.ring.castShadow = true; this.rig.b.spine.add(this.ring); this.ring.position.set(0, -.46, 0);
    this.tails = [0, 1].map(k => { const N = 7 + k, W = 3, g = new THREE.BufferGeometry(), c = new Uint8Array(N * W * 3), m = new Uint8Array(N * W * 4), ix = []; for (let i = 0; i < N * W; i++) { const f = .8 + .3 * ((i * 7) % 3) / 3; c.set(BLUE.map(q => Math.sqrt(q * f) * 255), i * 3); } for (let i = 0; i < N - 1; i++) for (let j = 0; j < W - 1; j++) { const a = i * W + j; ix.push(a, a + 1, a + W, a + 1, a + W + 1, a + W); } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * W * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N * W * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3, true)); g.setAttribute('aMat', new THREE.BufferAttribute(m, 4, true)); g.setIndex(ix); const mesh = new THREE.Mesh(g, this.sm); mesh.frustumCulled = false; mesh.castShadow = true; this.scene.add(mesh); return { N, W, mesh, p: Array.from({ length: N }, () => new THREE.Vector3(0, -50, 0)), o: Array.from({ length: N }, () => new THREE.Vector3(0, -50, 0)), k }; });
  }
  dispose() { this.scene.remove(this.g); for (const t of this.tails) this.scene.remove(t.mesh); }
  set visible(v) { this.g.visible = v; for (const t of this.tails) t.mesh.visible = v; }
  headPos(o) { return this.rig.b.head.localToWorld(o.set(0, .48, -.02)); }
  handPos(i, o) { return this.rig.b[i ? 'handR' : 'handL'].localToWorld(o.set(0, -.08, .02)); }
  resetScarf() { for (const t of this.tails) t.reset = 1; }
  // st: {speed, max, grounded, vy, turn, act:{pose, w}}; act.pose = {bone:[x,y,z], hy, hx, hz, sq}
  update(dt, st) {
    this.t += dt; const b = this.rig.b, rest = this.rig.rest, sp = st.speed || 0, run = clamp(sp / 5.2), air = this.air = damp(this.air || 0, st.grounded === false ? 1 : 0, 14, dt); this.w = damp(this.w, clamp(sp / 1.1), 12, dt); const w = this.w;
    const stance = lerp(.58, .36, run), s = lerp(.10, .27, run), cyc = 2 * s / stance * this.scale; this.phase = (this.phase + (sp * dt) / cyc) % 1; const ph = this.phase, br = Math.sin(this.t * 2.1);
    const a = st.act, aw = a ? a.w : 0, ap = a ? a.pose : {};
    const P = {}; // locomotion
    const sw = Math.sin(ph * TAU), cw = Math.cos(ph * TAU), bob = (Math.abs(Math.sin(ph * TAU + .9)) - .5) * w;
    P.hips = [.06 * w + run * .16 * w, sw * .16 * w, cw * .07 * w]; P.spine = [.03 * br * (1 - w) + run * .16 * w, -sw * .30 * w, -cw * .08 * w]; P.head = [-run * .26 * w - .02 * br + this.look[1], sw * .16 * w + this.look[0], cw * .05 * w + .035 * Math.sin(this.t * .7) * (1 - w)];
    P.armL = [sw * (.35 + .75 * run) * w - .04 * br, 0, .12 + .06 * br + .22 * run * w]; P.armR = [-sw * (.35 + .75 * run) * w - .04 * br, 0, -.12 - .06 * br - .22 * run * w]; P.foreL = [-.25 - .75 * run * w - .2 * Math.max(0, -sw) * w, 0, -.05]; P.foreR = [-.25 - .75 * run * w - .2 * Math.max(0, sw) * w, 0, .05]; P.handL = [0, 0, 0]; P.handR = [0, 0, 0];
    if (air > .01) { const up = clamp((st.vy || 0) / 6, -1, 1); const J = { armL: [-.5 + up * .5, 0, 1.15 - up * .5], armR: [-.5 + up * .5, 0, -1.15 + up * .5], foreL: [-.7, 0, 0], foreR: [-.7, 0, 0], spine: [.12 - up * .16, 0, 0], head: [-.18 + (-up) * .25, 0, 0] }; for (const k in J) P[k] = P[k].map((v, i) => lerp(v, J[k][i], air)); }
    let hy = bob * .045 * (.5 + run) + .006 * br * (1 - w) - (1 - w) * .008, hx = 0, hz = 0;
    if (aw) { for (const k in ap) if (Array.isArray(ap[k])) P[k] = (P[k] || [0, 0, 0]).map((v, i) => lerp(v, ap[k][i], aw)); hy = lerp(hy, ap.hy || 0, aw * .9); hx = (ap.hx || 0) * aw; hz = (ap.hz || 0) * aw; }
    if (this.sit) { hy = lerp(hy, -.2, this.sit); P.hips[0] = lerp(P.hips[0], -.05, this.sit); }
    b.hips.position.set(rest.hips.x + hx, rest.hips.y + hy, rest.hips.z + hz);
    for (const k of ['hips', 'spine', 'head', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR']) b[k].rotation.set(...P[k]);
    // legs: feet are placed, knees follow
    for (const L of ['L', 'R']) {
      const p = (ph + (L === 'L' ? 0 : .5)) % 1; let fz, fy, fp; if (p < stance) { const q = p / stance; fz = lerp(s, -s, q); fy = 0; fp = lerp(-.28, .25, q) * run; if (q > .75) fp += (q - .75) * 2.2 * run; } else { const q = (p - stance) / (1 - stance); fz = lerp(-s, s, q * q * (3 - 2 * q)); fy = Math.sin(q * Math.PI) * lerp(.05, .13, run); fp = Math.sin(q * Math.PI * 1.1 + .4) * .7 * run - .1; }
      fz *= w; fy *= w; fp *= w; const sd = L === 'L' ? 1 : -1; let fx = 0;
      const idz = sd * .012; fz += idz * (1 - w);
      if (air > .01) { fz = lerp(fz, sd * .07 - .02, air); fy = lerp(fy, .10 + sd * .03, air); fp = lerp(fp, .5, air); }
      if (aw && ap['f' + L]) { fz = lerp(fz, ap['f' + L][1], aw); fy = lerp(fy, ap['f' + L][0], aw); fx = (ap['f' + L][2] || 0) * aw; }
      if (this.sit) { fz = lerp(fz, .24, this.sit); fy = lerp(fy, .03 - .0, this.sit); fp = lerp(fp, -.7, this.sit); }
      const ty = (rest.footL.y + rest.shinL.y) + fy - (hy), tz = fz - hz, hr = -b.hips.rotation.x, cy = ty * Math.cos(hr) - tz * Math.sin(hr), cz = ty * Math.sin(hr) + tz * Math.cos(hr);
      const d = clamp(Math.hypot(cy, cz), .06, .2785), base = Math.atan2(cz, -cy), a1 = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), kn = Math.PI - Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
      b['leg' + L].rotation.set(-(base + a1), 0, fx * 3); b['shin' + L].rotation.set(kn, 0, 0); b['foot' + L].rotation.set(base + a1 - kn - b.hips.rotation.x + fp, sd * .12, -fx * 3);
    }
    // rolled up like a lump of clay
    const bl = this.ball; if (bl > .001) { const m = (k, x, y, z, sc) => { b[k].rotation.x = lerp(b[k].rotation.x, x, bl); b[k].rotation.y = lerp(b[k].rotation.y, y, bl); b[k].rotation.z = lerp(b[k].rotation.z, z, bl); }; m('spine', .5, 0, 0); m('head', .75, 0, 0); m('armL', -1.1, 0, -.35); m('armR', -1.1, 0, .35); m('foreL', -1.3, 0, 0); m('foreR', -1.3, 0, 0); m('legL', -1.9, 0, 0); m('legR', -1.9, 0, 0); m('shinL', 1.6, 0, 0); m('shinR', 1.6, 0, 0); }
    // squash and stretch, a spring
    dt = Math.min(dt, .04); if (!(Math.abs(this.squash) < 1)) this.squash = this.sqv = 0; this.sqv += (-this.squash * 260 - this.sqv * 17) * dt; this.squash += this.sqv * dt; const q = clamp(this.squash + (ap.sq || 0) * aw, -.4, .45); b.root.scale.set(1 - q * .5, 1 + q, 1 - q * .5);
    b.handL.scale.setScalar(this.handS[0]); b.handR.scale.setScalar(this.handS[1]);
    // blink: eyes are little coals that dim for a moment
    this.blinkT -= dt; if (this.blinkT < 0) this.blinkT = 1.5 + Math.random() * 4; this.u.uGlow.value = this.wake * (this.blinkT < .12 ? .12 : 1);
    this.u.uFlash.value.multiplyScalar(Math.exp(-dt * 16)); if (this.u.uFlash.value.r < .02) this.u.uFlash.value.setRGB(0, 0, 0); this.sm.userData.u.uAmb.value.copy(this.u.uAmb.value);
  }
  cloth(dt, wind = 1) { // blue rag ends
    this.g.updateWorldMatrix(true, true); const sp = this.rig.b.spine; dt = Math.min(dt, .033); if (dt <= 0) return;
    for (const t of this.tails) { const root = sp.localToWorld(V.set(.06 + t.k * .05, .24 - t.k * .02, -.2)).clone(), seg = .085 * this.scale * (1 + t.k * .12); const side = V2.set(1, 0, 0).transformDirection(this.g.matrixWorld).clone(), back = new THREE.Vector3(0, 0, -1).transformDirection(this.g.matrixWorld), cen = this.g.position;
      if (t.reset || t.p[0].distanceToSquared(root) > 4) { t.p.forEach((p, i) => { p.copy(root).addScaledVector(back, i * seg * .5); p.y -= i * seg * .8; t.o[i].copy(p); }); t.reset = 0; }
      const n = this.t * 2.3 + t.k; for (let i = 1; i < t.N; i++) { const p = t.p[i], o = t.o[i], vx = p.x - o.x, vy = p.y - o.y, vz = p.z - o.z; o.copy(p); const wx = noise3(n + i * .25, t.k * 3, 0) * 3.2 * wind + .9 * wind, wz = noise3(n + i * .25, 9, t.k * 3) * 3.2 * wind; p.x += vx * .94 + (wx + back.x * 1.5) * dt * dt; p.y += vy * .94 - 7 * dt * dt; p.z += vz * .94 + (wz + back.z * 1.5) * dt * dt; }
      for (let it = 0; it < 5; it++) { t.p[0].copy(root); for (let i = 1; i < t.N; i++) { const a = t.p[i - 1], b = t.p[i]; V.subVectors(b, a); const d = V.length() || 1e-4, k = (d - seg) / d; if (i === 1) b.addScaledVector(V, -k); else { a.addScaledVector(V, k * .5); b.addScaledVector(V, -k * .5); } const dx = b.x - cen.x, dz = b.z - cen.z, r = Math.hypot(dx, dz), m = .30 * this.scale; if (r < m && b.y < cen.y + .95 * this.scale) { const q = m / (r || 1); b.x = cen.x + dx * q; b.z = cen.z + dz * q; } if (b.y < cen.y + .03) b.y = cen.y + .03; } } t.p[0].copy(root);
      const A = t.mesh.geometry.attributes.position; for (let i = 0; i < t.N; i++) { const f = i / (t.N - 1), wd = lerp(.035, .062, smooth(0, .4, f)) * this.scale * (i === t.N - 1 ? .8 : 1), tw = Math.sin(this.t * 3 + i * .8 + t.k * 2) * .35; for (let j = 0; j < t.W; j++) { const o = j - 1; A.setXYZ(i * t.W + j, t.p[i].x + side.x * o * wd, t.p[i].y + tw * o * wd * .7 + (i === t.N - 1 && j === 1 ? -.02 : 0), t.p[i].z + side.z * o * wd); } } A.needsUpdate = true; t.mesh.geometry.computeVertexNormals();
    }
  }
}
// keyframe helper: keys [{t, e?, ...pose}] ; returns blended pose at time
export function keyPose(keys, t) {
  let i = 0; while (i < keys.length - 1 && t >= keys[i + 1].t) i++; const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)]; let f = b === a ? 0 : clamp((t - a.t) / (b.t - a.t)); f = b.e ? b.e(f) : f * f * (3 - 2 * f); const o = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { if (k === 't' || k === 'e') continue; const x = a[k], y = b[k]; const arr = Array.isArray(x) || Array.isArray(y); if (arr) { const X = x || [0, 0, 0], Y = y || [0, 0, 0]; o[k] = X.map((v, j) => lerp(v, Y[j] || 0, f)); } else o[k] = lerp(x || 0, y || 0, f); } return o;
}
