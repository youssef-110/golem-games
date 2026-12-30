// Hand-made shapes. Nothing here has a sharp machine edge: boxes are pillowed, pots are thrown, roofs sag.
import * as THREE from 'three';
import { noise3, rng, clamp, lerp, smooth, TAU, hex } from './core.js';
const v = new THREE.Vector3(), nn = new THREE.Vector3(), nm = new THREE.Matrix3();

// Pillowed box: corners rounded by radius r. seg = subdivisions per side.
const boxCache = new Map();
export function soft(w, h, d, r = .12, seg = 0, segY = 0) {
  r = Math.min(r, w / 2 * .98, h / 2 * .98, d / 2 * .98);
  const key = [w.toFixed(2), h.toFixed(2), d.toFixed(2), r.toFixed(3), seg, segY].join();
  if (boxCache.has(key)) return boxCache.get(key);
  const cuts = (L, sg) => { const c = [-L / 2, -L / 2 + r * .3, -L / 2 + r]; const n = sg ? Math.max(1, Math.round((L - 2 * r) / sg)) : 1; for (let i = 1; i < n; i++) c.push(-L / 2 + r + (L - 2 * r) * i / n); c.push(L / 2 - r, L / 2 - r * .3, L / 2); return c; };
  const cx = cuts(w, seg), cy = cuts(h, segY || seg), cz = cuts(d, seg), pos = [], nor = [], idx = [];
  const face = (A, B, map) => { const o = pos.length / 3; for (const b of B) for (const a of A) { const [x, y, z] = map(a, b); const ix = clamp(x, -w / 2 + r, w / 2 - r), iy = clamp(y, -h / 2 + r, h / 2 - r), iz = clamp(z, -d / 2 + r, d / 2 - r); v.set(x - ix, y - iy, z - iz); if (v.lengthSq() < 1e-9) v.set(0, 1, 0); v.normalize(); pos.push(ix + v.x * r, iy + v.y * r, iz + v.z * r); nor.push(v.x, v.y, v.z); }
    const n = A.length; for (let j = 0; j < B.length - 1; j++) for (let i = 0; i < n - 1; i++) { const a = o + j * n + i; idx.push(a, a + 1, a + n + 1, a, a + n + 1, a + n); } };
  face(cx, cy, (a, b) => [a, b, d / 2]); face([...cx].reverse(), cy, (a, b) => [a, b, -d / 2]);
  face([...cz].reverse(), cy, (a, b) => [w / 2, b, a]); face(cz, cy, (a, b) => [-w / 2, b, a]);
  face(cx, [...cz].reverse(), (a, b) => [a, h / 2, b]); face(cx, cz, (a, b) => [a, -h / 2, b]);
  const g = mk(pos, nor, idx); boxCache.set(key, g); return g;
}
export function mk(pos, nor, idx) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); if (nor) g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); else g.computeVertexNormals(); return g; }
// Thrown on the wheel. prof: [[radius,height],...] smoothed; ridge = finger lines left by throwing.
export function lathe(prof, seg = 20, { ridge = 0, smoothN = 3, wob = 0, seed = 0, arc = TAU } = {}) {
  let pts = prof.map(p => new THREE.Vector2(p[0], p[1]));
  if (smoothN) pts = new THREE.SplineCurve(pts).getPoints(prof.length * smoothN);
  if (ridge) pts.forEach((p, i) => { if (i && i < pts.length - 1) p.x += Math.sin(i * 2.4) * ridge; });
  pts.forEach(p => { p.x = Math.max(0, p.x); });
  const g = new THREE.LatheGeometry(pts, seg, 0, arc);
  if (wob) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + wob * noise3(x * .9 + seed, y * .9, z * .9); p.setXYZ(i, x * k, y, z * k); } }
  return clean(g);
}
function clean(g) { g.deleteAttribute('uv'); return g; }
export const sphere = (r = 1, a = 14, b = 10) => clean(new THREE.SphereGeometry(r, a, b));
export const cyl = (r0, r1, h, s = 12) => { const b = Math.min(r0, r1, h) * .18; return lathe([[0, 0], [r0 - b, 0], [r0, b], [r1, h - b], [r1 - b, h], [0, h]], s, { smoothN: 0 }); };
export const torus = (R, r, a = 8, b = 24, arc = TAU) => clean(new THREE.TorusGeometry(R, r, a, b, arc));
// Tube through points, radius may be a function of t.
export function tube(pts, rad = .05, seg = 6, n = 0) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : new THREE.Vector3(...p)));
  n = n || Math.max(4, pts.length * 4); const fr = c.computeFrenetFrames(n), pos = [], nor = [], idx = [];
  const rf = typeof rad === 'function' ? rad : () => rad;
  for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n), r = rf(i / n); for (let j = 0; j < seg; j++) { const a = j / seg * TAU, s = Math.sin(a), k = -Math.cos(a); v.copy(fr.normals[i]).multiplyScalar(k).addScaledVector(fr.binormals[i], s).normalize(); pos.push(p.x + v.x * r, p.y + v.y * r, p.z + v.z * r); nor.push(v.x, v.y, v.z); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg; idx.push(a, a + seg, b, b, a + seg, b + seg); }
  // caps
  for (const e of [0, n]) { const p = c.getPointAt(e / n), t = c.getTangentAt(e / n).multiplyScalar(e ? 1 : -1), o = pos.length / 3, r = rf(e / n); pos.push(p.x + t.x * r * .6, p.y + t.y * r * .6, p.z + t.z * r * .6); nor.push(t.x, t.y, t.z); for (let j = 0; j < seg; j++) { const a = e * seg + j, b = e * seg + (j + 1) % seg; e ? idx.push(a, o, b) : idx.push(a, b, o); } }
  return mk(pos, nor, idx);
}
// Barrel roof tile, 1 long (z) x 1 wide (x)
export const tileGeo = (() => { const pos = [], nor = [], idx = [], S = 5; for (let k = 0; k < 2; k++) { const r = k ? .46 : .56, z = k ? -.55 : .55; for (let j = 0; j <= S; j++) { const a = Math.PI * j / S; pos.push(-Math.cos(a) * r, Math.sin(a) * r * .55, z); nor.push(-Math.cos(a), Math.sin(a), .12); } }
  for (let j = 0; j < S; j++) idx.push(j, j + S + 2, j + 1, j, j + S + 1, j + S + 2);
  const o = pos.length / 3; for (let j = 0; j <= S; j++) { const a = Math.PI * j / S; for (const r of [.56, .42]) { pos.push(-Math.cos(a) * r, Math.sin(a) * r * .55 - (r < .5 ? .02 : 0), .55); nor.push(0, .1, 1); } } for (let j = 0; j < S; j++) { const a = o + j * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const g = mk(pos, nor, idx.map((x, i) => x)); return fixWinding(g); })();
function fixWinding(g) { const p = g.attributes.position, n = g.attributes.normal, ix = g.index.array; const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), m = new THREE.Vector3(); for (let i = 0; i < ix.length; i += 3) { a.fromBufferAttribute(p, ix[i]); b.fromBufferAttribute(p, ix[i + 1]); c.fromBufferAttribute(p, ix[i + 2]); m.fromBufferAttribute(n, ix[i]); b.sub(a); c.sub(a); if (b.cross(c).dot(m) < 0) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } } return g; }
export { fixWinding };
export const lump = (() => { const c = new Map(); return (seed = 0, det = 2) => { const k = seed + '_' + det; if (c.has(k)) return c.get(k); const g = new THREE.IcosahedronGeometry(1, det); clean(g); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const s = 1 + .38 * noise3(v.x * 1.3 + seed * 7, v.y * 1.3, v.z * 1.3); p.setXYZ(i, v.x * s, v.y * s, v.z * s); } g.computeVertexNormals(); const m = weld(g); c.set(k, m); return m; }; })();
export function weld(g) { const p = g.attributes.position, map = new Map(), pos = [], idx = []; for (let i = 0; i < p.count; i++) { const k = [p.getX(i).toFixed(4), p.getY(i).toFixed(4), p.getZ(i).toFixed(4)].join(); if (!map.has(k)) { map.set(k, pos.length / 3); pos.push(p.getX(i), p.getY(i), p.getZ(i)); } idx.push(map.get(k)); } return mk(pos, null, g.index ? [...g.index.array].map(i => idx[i]) : idx); }

// Pot silhouettes [radius,height] in units of height 1
export const POTS = {
  jar: [[0, 0], [.2, 0], [.24, .03], [.38, .3], [.4, .52], [.3, .8], [.19, .88], [.2, .95], [.25, 1], [.21, 1], [.15, .92], [.15, .85], [0, .8]],
  amphora: [[0, 0], [.1, 0], [.12, .04], [.27, .35], [.3, .58], [.2, .78], [.1, .86], [.095, .94], [.16, 1], [.13, 1], [.07, .95], [0, .9]],
  bowl: [[0, 0], [.25, 0], [.26, .1], [.5, .35], [.78, .75], [.86, 1], [.8, 1], [.7, .74], [.42, .34], [0, .22]],
  squat: [[0, 0], [.35, 0], [.4, .06], [.62, .35], [.6, .62], [.38, .85], [.34, .92], [.42, 1], [.36, 1], [.28, .92], [0, .85]],
  bottle: [[0, 0], [.22, 0], [.26, .04], [.3, .25], [.27, .45], [.1, .62], [.07, .85], [.12, 1], [.08, 1], [.05, .9], [0, .88]],
  urn: [[0, 0], [.28, 0], [.28, .06], [.18, .1], [.36, .38], [.43, .62], [.34, .84], [.24, .9], [.33, .97], [.3, 1], [.2, .92], [0, .86]],
  cup: [[0, 0], [.3, 0], [.34, .05], [.42, .5], [.46, 1], [.4, 1], [.36, .5], [0, .15]],
};
const potC = new Map();
export function pot(kind, seg = 16, ridge = .008) { const k = kind + seg + ridge; if (!potC.has(k)) potC.set(k, lathe(POTS[kind], seg, { ridge })); return potC.get(k); }

// Collects coloured shapes into a few big meshes, cut in squares so that the camera can skip what it does not see.
export class Builder {
  constructor({ cell = 26, wobble = .05, seed = 1 } = {}) { this.cell = cell; this.wobble = wobble; this.chunks = new Map(); this.rnd = rng(seed); this.lamps = []; this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.tris = 0; this.stack = []; }
  push(x, y, z, ry = 0, s = 1) { const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s)); if (this.stack.length) m.premultiply(this.stack[this.stack.length - 1]); this.stack.push(m); return this; }
  pop() { this.stack.pop(); return this; }
  at(x, y, z) { v.set(x, y, z); if (this.stack.length) v.applyMatrix4(this.stack[this.stack.length - 1]); return [v.x, v.y, v.z]; }
  // style: col [r,g,b] or fn(localpos)->col ; g gloss ; e emission ; grp 1 = lights up with the kiln ; sway ; vary colour variation
  add(geo, x, y, z, st = {}, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    this.m.compose(v.set(x, y, z), this.q.setFromEuler(this.e.set(rx, ry, rz, 'YXZ')), nn.set(sx, sy, sz));
    return this.addM(geo, this.m, st);
  }
  addM(geo, M, st = {}) {
    if (this.stack.length) M = new THREE.Matrix4().multiplyMatrices(this.stack[this.stack.length - 1], M);
    const e = M.elements, key = Math.floor(e[12] / this.cell) + ',' + Math.floor(e[14] / this.cell) + (st.layer || '');
    let c = this.chunks.get(key); if (!c) this.chunks.set(key, c = { p: new Grow(Float32Array), n: new Grow(Float32Array), c: new Grow(Uint8Array), m: new Grow(Uint8Array), i: new Grow(Uint32Array), layer: st.layer });
    const p = geo.attributes.position, n = geo.attributes.normal, ix = geo.index.array, base = c.p.n / 3; nm.getNormalMatrix(M);
    const vary = st.vary === undefined ? .1 : st.vary, k = 1 + (this.rnd() * 2 - 1) * vary, hue = (this.rnd() * 2 - 1) * vary * .4, cf = typeof st.col === 'function' ? st.col : null; let col = cf ? null : st.col || [.5, .5, .5];
    const wob = st.wob === undefined ? this.wobble : st.wob, g = clamp(st.g || 0) * 255, em = clamp((st.e || 0) / 8) * 255, grp = (st.grp || 0) * 255, sway = clamp(st.sway || 0) * 255, swayf = st.swayf;
    c.p.need(p.count * 3); c.n.need(p.count * 3); c.c.need(p.count * 3); c.m.need(p.count * 4); c.i.need(ix.length);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); if (cf) col = cf(v.x, v.y, v.z); if (st.warp) st.warp(v);
      const sw = swayf ? clamp(swayf(v.x, v.y, v.z)) * 255 : sway;
      v.applyMatrix4(M);
      if (wob) { const f = .55; const a = noise3(v.x * f, v.y * f, v.z * f), b = noise3(v.x * f + 31, v.y * f, v.z * f + 9), d = noise3(v.x * f, v.y * f + 17, v.z * f + 40); v.x += a * wob; v.y += b * wob * .7; v.z += d * wob; }
      c.p.add3(v.x, v.y, v.z); nn.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); c.n.add3(nn.x, nn.y, nn.z);
      c.c.add3(tb(col[0] * k * (1 + hue)), tb(col[1] * k), tb(col[2] * k * (1 - hue))); c.m.add4(g, em, grp, sw);
    }
    const flip = M.determinant() < 0; for (let i = 0; i < ix.length; i += 3) flip ? c.i.add3(ix[i] + base, ix[i + 2] + base, ix[i + 1] + base) : c.i.add3(ix[i] + base, ix[i + 1] + base, ix[i + 2] + base);
    this.tris += ix.length / 3; return this;
  }
  lamp(x, y, z, col = [1, .55, .2], pow = 3, rad = 9, grp = 0) { [x, y, z] = this.at(x, y, z); this.lamps.push({ x, y, z, col, pow, rad, grp }); return this; }
  // Light of every lamp is baked into the corners of the meshes: hundreds of lamps cost nothing.
  build(mat, group) {
    const cs = 8, grid = new Map(); for (const l of this.lamps) for (let i = Math.floor((l.x - l.rad) / cs); i <= Math.floor((l.x + l.rad) / cs); i++) for (let j = Math.floor((l.z - l.rad) / cs); j <= Math.floor((l.z + l.rad) / cs); j++) { const k = i + ',' + j; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(l); }
    const out = [];
    for (const c of this.chunks.values()) {
      const N = c.p.n / 3, P = c.p.a, Q = c.n.a, L1 = new Uint8Array(N * 3), L2 = new Uint8Array(N * 3); let lk = null, ll = null;
      for (let i = 0; i < N; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], k = Math.floor(x / cs) * 4096 + Math.floor(z / cs); if (k !== lk) { lk = k; ll = grid.get(Math.floor(x / cs) + ',' + Math.floor(z / cs)); } if (!ll) continue;
        let a = 0, b = 0, d = 0, a2 = 0, b2 = 0, d2 = 0;
        for (const l of ll) { const dx = l.x - x, dy = l.y - y, dz = l.z - z, q = dx * dx + dy * dy + dz * dz; if (q > l.rad * l.rad) continue; const r = Math.sqrt(q) + 1e-4, nl = Math.max(0, (Q[i * 3] * dx + Q[i * 3 + 1] * dy + Q[i * 3 + 2] * dz) / r * .75 + .25); let f = 1 - r / l.rad; f = f * f * l.pow * nl / (1 + q * .12); if (l.grp) { a2 += l.col[0] * f; b2 += l.col[1] * f; d2 += l.col[2] * f; } else { a += l.col[0] * f; b += l.col[1] * f; d += l.col[2] * f; } }
        const e = x => Math.min(255, Math.sqrt(x / 6) * 255); L1[i * 3] = e(a); L1[i * 3 + 1] = e(b); L1[i * 3 + 2] = e(d); L2[i * 3] = e(a2); L2[i * 3 + 1] = e(b2); L2[i * 3 + 2] = e(d2); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(c.p.done(), 3)); g.setAttribute('normal', new THREE.BufferAttribute(c.n.done(), 3)); g.setAttribute('color', new THREE.BufferAttribute(c.c.done(), 3, true)); g.setAttribute('aMat', new THREE.BufferAttribute(c.m.done(), 4, true)); g.setAttribute('aL1', new THREE.BufferAttribute(L1, 3, true)); g.setAttribute('aL2', new THREE.BufferAttribute(L2, 3, true)); g.setIndex(new THREE.BufferAttribute(c.i.done(), 1)); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mat); m.castShadow = c.layer !== 'far' && c.layer !== 'flat'; m.receiveShadow = c.layer !== 'far'; m.matrixAutoUpdate = false; m.userData.layer = c.layer; group.add(m); out.push(m);
    }
    this.chunks.clear(); return out;
  }
}
const tb = x => Math.min(255, Math.max(0, Math.sqrt(Math.max(0, x)) * 255)); // stored as square root for precision in the dark
class Grow { constructor(T) { this.T = T; this.a = new T(3072); this.n = 0; } need(k) { if (this.n + k > this.a.length) { const b = new this.T(Math.max(this.a.length * 2, this.n + k)); b.set(this.a.subarray(0, this.n)); this.a = b; } } add3(x, y, z) { const a = this.a; let n = this.n; a[n++] = x; a[n++] = y; a[n++] = z; this.n = n; } add4(x, y, z, w) { const a = this.a; let n = this.n; a[n++] = x; a[n++] = y; a[n++] = z; a[n++] = w; this.n = n; } done() { return this.a.slice(0, this.n); } }
// gives loose geometry (enemies, props) the attributes the clay material wants
export function dress(geo, st = {}) { const n = geo.attributes.position.count, c = new Uint8Array(n * 3), m = new Uint8Array(n * 4), cf = typeof st.col === 'function' ? st.col : null, p = geo.attributes.position; geo = geo.clone(); for (let i = 0; i < n; i++) { const col = cf ? cf(p.getX(i), p.getY(i), p.getZ(i)) : st.col || [.5, .5, .5]; for (let k = 0; k < 3; k++) c[i * 3 + k] = tb(col[k]); const g = typeof st.g === 'function' ? st.g(p.getX(i), p.getY(i), p.getZ(i)) : st.g || 0; m[i * 4] = clamp(g) * 255; m[i * 4 + 1] = clamp((st.e || 0) / 8) * 255; m[i * 4 + 2] = (st.grp || 0) * 255; } geo.setAttribute('color', new THREE.BufferAttribute(c, 3, true)); geo.setAttribute('aMat', new THREE.BufferAttribute(m, 4, true)); return geo; }
export function merge(list) { // [geo dressed, matrix]
  let N = 0, I = 0; for (const [g] of list) { N += g.attributes.position.count; I += g.index.count; } const P = new Float32Array(N * 3), Q = new Float32Array(N * 3), C = new Uint8Array(N * 3), M = new Uint8Array(N * 4), X = new Uint32Array(I); let o = 0, q = 0;
  for (const [g, m] of list) { const p = g.attributes.position, n = g.attributes.normal; nm.getNormalMatrix(m); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); nn.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); P.set([v.x, v.y, v.z], (o + i) * 3); Q.set([nn.x, nn.y, nn.z], (o + i) * 3); } C.set(g.attributes.color.array, o * 3); M.set(g.attributes.aMat.array, o * 4); const ix = g.index.array; for (let i = 0; i < ix.length; i++) X[q++] = ix[i] + o; o += p.count; }
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.BufferAttribute(Q, 3)); r.setAttribute('color', new THREE.BufferAttribute(C, 3, true)); r.setAttribute('aMat', new THREE.BufferAttribute(M, 4, true)); r.setIndex(new THREE.BufferAttribute(X, 1)); return r;
}
export const mat4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz));

// paving stone / plank: a cheap pillow, 1 x 1, top at y=0
export const slab = (() => { const c = [-.5, -.47, -.38, .38, .47, .5], h = [-.16, -.03, 0, 0, -.03, -.16], pos = [], idx = []; for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) pos.push(c[i], Math.min(h[i], h[j]), c[j]); for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { const a = j * 6 + i; idx.push(a, a + 6, a + 1, a + 1, a + 6, a + 7); } return mk(pos, null, idx); })();
// boat hull, 1 long
export const hull = (() => { const N = 14, M = 8, pos = [], idx = []; for (const inn of [0, 1]) { const o = pos.length / 3; for (let i = 0; i <= N; i++) { const t = i / N * 2 - 1, w = Math.pow(1 - Math.pow(Math.abs(t), 2.4), .7) * .2 * (inn ? .86 : 1) + .004, sh = .1 + .13 * t * t, dp = -.1 * (1 - t * t * .7) + (inn ? .03 : 0); for (let j = 0; j <= M; j++) { const a = Math.PI * j / M; pos.push(-Math.cos(a) * w, lerp(sh, dp, Math.pow(Math.sin(a), .7)), t * .5 * (inn ? .95 : 1)); } } for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = o + i * (M + 1) + j, b = a + M + 1; inn ? idx.push(a, a + 1, b, a + 1, b + 1, b) : idx.push(a, b, a + 1, a + 1, b, b + 1); } } const H = (N + 1) * (M + 1); for (let i = 0; i < N; i++) for (const j of [0, M]) { const a = i * (M + 1) + j, b = a + M + 1; j ? idx.push(a, a + H, b, b, a + H, b + H) : idx.push(a, b, a + H, b, b + H, a + H); } return mk(pos, null, idx); })();
// curved shard of a broken pot, about 1 big
const shC = new Map();
export function shard(seed = 0) { if (shC.has(seed)) return shC.get(seed); const r = rng(seed + 300), N = 5, a0 = r.r(.5, .9), R = r.r(.7, 1.4), pos = [], idx = [], th = .05; const edge = []; const K = r.i(4, 6); for (let k = 0; k < K; k++) edge.push([Math.cos(k / K * TAU + r() * .6) * r.r(.38, .62), Math.sin(k / K * TAU + r() * .6) * r.r(.38, .62)]); const pt = (u, v, o) => { const a = u / R, q = R + o; return [Math.sin(a) * q, v, Math.cos(a) * q - R]; };
  for (const o of [0, -th]) { const c = pos.length / 3; pos.push(...pt(0, 0, o)); for (const s of [.55, 1]) for (let k = 0; k < K; k++) for (let m = 0; m < 2; m++) { const A = edge[k], B = edge[(k + 1) % K], f = m / 2; pos.push(...pt(lerp(A[0], B[0], f) * s, lerp(A[1], B[1], f) * s, o)); } const n = K * 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n, t = [c, c + 1 + i, c + 1 + j, c + 1 + i, c + 1 + n + i, c + 1 + n + j, c + 1 + i, c + 1 + n + j, c + 1 + j]; if (o) for (let q = 0; q < 9; q += 3) [t[q + 1], t[q + 2]] = [t[q + 2], t[q + 1]]; idx.push(...t); } }
  const n = K * 2, H = pos.length / 6; const base = pos.length / 3; for (let i = 0; i < n; i++) for (const o of [0, H]) { const a = 1 + n + i + o; pos.push(pos[a * 3], pos[a * 3 + 1], pos[a * 3 + 2]); } for (let i = 0; i < n; i++) { const a = base + i * 2, b = base + (i + 1) % n * 2; idx.push(a, a + 1, b, b, a + 1, b + 1); } const g = mk(pos, null, idx); shC.set(seed, g); return g; }
