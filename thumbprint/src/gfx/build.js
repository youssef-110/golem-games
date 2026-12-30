// Builds the static world out of thrown, rolled and pressed clay shapes, merged into few meshes.
import * as THREE from 'three';
import { noise3, TAU, lerp, clamp, rng } from '../core/math.js';
import { clayMaterial, BAND } from './clay.js';

const _c = new THREE.Color(), _v = new THREE.Vector3(), _n = new THREE.Vector3(), _m3 = new THREE.Matrix3();
export const C = x => (x && x.isColor) ? x : new THREE.Color(x);
export const M4 = (x = 0, y = 0, z = 0, ry = 0, s = 1, rx = 0, rz = 0) => { const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')); const S = Array.isArray(s) ? s : [s, s, s]; m.scale(_v.set(...S)); m.setPosition(x, y, z); return m; };
export const mul = (a, b) => a.clone().multiply(b);

// Smooth a rough profile [[r,y],...] into a thrown one.
export function throwProfile(pts, n = 26, sharp = .35) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], 0)), false, 'catmullrom', sharp);
  return c.getPoints(n).map(p => [Math.max(p.x, 0), p.y]);
}
export const profR = (prof, y) => { for (let i = 1; i < prof.length; i++) { const a = prof[i - 1], b = prof[i]; if ((y >= a[1] && y <= b[1]) || (y <= a[1] && y >= b[1])) return lerp(a[0], b[0], (y - a[1]) / ((b[1] - a[1]) || 1)); } return prof[prof.length - 1][0]; };

/* Every part takes o = { m:Matrix4, col, col2 (lower colour), glaze, glazeY:[yFull,yNone] | glazeAll, rings, win, em, sway, wob, band:[{row,y0,y1,rep}] } */
// The same shape with fewer triangles, for far away and for the mirror: corners that share a small cell become one.
function coarse(q, cell) {
  const A = q.attributes, p = A.position.array, n = A.normal.array, I = q.index.array, N = p.length / 3, cells = new Map(), verts = new Map(), src = [], pos = [], map = new Int32Array(N), cellOf = new Int32Array(N);
  for (let i = 0; i < N; i++) { const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], k = ((Math.floor(x / cell) + 4096) * 8192 + Math.floor(z / cell) + 4096) * 2048 + Math.floor(y / cell) + 1024; let c = cells.get(k); if (c === undefined) { c = i; cells.set(k, c); } cellOf[i] = c;
    const o = (n[i * 3] > .35 ? 2 : n[i * 3] < -.35 ? 0 : 1) + 3 * (n[i * 3 + 1] > .35 ? 2 : n[i * 3 + 1] < -.35 ? 0 : 1) + 9 * (n[i * 3 + 2] > .35 ? 2 : n[i * 3 + 2] < -.35 ? 0 : 1), kv = c * 27 + o; let v = verts.get(kv); if (v === undefined) { v = src.length; verts.set(kv, v); src.push(i); pos.push(c); } map[i] = v; }
  const out = [], seen = new Set(); for (let i = 0; i < I.length; i += 3) { const a = cellOf[I[i]], b = cellOf[I[i + 1]], c = cellOf[I[i + 2]]; if (a === b || b === c || a === c) continue; const lo = Math.min(a, b, c), hi = Math.max(a, b, c), id = ((lo * N + hi) * N + a + b + c - lo - hi) * 2 + ((a === lo ? b === hi : b === lo ? c === hi : a === hi) ? 1 : 0); if (seen.has(id)) continue; seen.add(id); out.push(map[I[i]], map[I[i + 1]], map[I[i + 2]]); }
  const g = new THREE.BufferGeometry(); for (const k in A) { const a = A[k], w = a.itemSize, d = new a.array.constructor(src.length * w), from = k === 'position' ? pos : src; for (let i = 0; i < src.length; i++) for (let j = 0; j < w; j++) d[i * w + j] = a.array[from[i] * w + j]; g.setAttribute(k, new THREE.BufferAttribute(d, w, a.normalized)); }
  g.setIndex(src.length > 65535 ? new THREE.Uint32BufferAttribute(out, 1) : new THREE.Uint16BufferAttribute(out, 1)); g.boundingSphere = q.boundingSphere; return g;
}
export const LOD = { on: true, near: 17, far: 42 };
const memo = new WeakMap(), sph = new THREE.Sphere();
export function giveLods(scene, fine) { // loose things that stand still or only move as a whole: pots, gates, glaze
  const out = []; scene.traverse(m => { if (!m.isMesh || m.isSkinnedMesh || m.isInstancedMesh || m.userData.lod || !m.geometry.index) return; const f = fine(m); if (!f || m.geometry.index.count < 1500) return; let l = memo.get(m.geometry); if (!l) { if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); memo.set(m.geometry, l = [m.geometry, coarse(m.geometry, f), coarse(m.geometry, f * 2.4)]); } m.userData.lod = l; out.push(m); }); return out;
}
export function pickLod(group, cam, mirror, loose) { // before every picture
  if (loose) for (const m of loose) { sph.copy(m.userData.lod[0].boundingSphere).applyMatrix4(m.matrixWorld); const d = LOD.on ? sph.distanceToPoint(cam) : 0; m.geometry = m.userData.lod[d > LOD.far || (mirror && d > LOD.near) ? 2 : d > LOD.near || (mirror && d > 5) ? 1 : 0]; }
  for (const m of group.children) { const l = m.userData.lod; if (!l) continue; const d = LOD.on ? m.userData.box.distanceToPoint(cam) : 0; m.geometry = l[d > LOD.far || (mirror && d > LOD.near) ? 2 : d > LOD.near || mirror ? 1 : 0]; }
}
export class Batch {
  constructor(chunk = 24) { this.chunks = new Map(); this.chunk = chunk; this.tris = 0; }
  _buf(x, z, kind) { const k = kind + Math.floor(x / this.chunk) + ',' + Math.floor(z / this.chunk); let b = this.chunks.get(k); if (!b) this.chunks.set(k, b = { kind, p: [], n: [], c: [], g: [], s: [], t: [], i: [] }); return b; }
  add(P, N, I, o = {}, uvY) { // P,N flat arrays in local space
    const m = o.m || M4(), e = m.elements, b = this._buf(e[12], e[14], o.kind || 'clay'); _m3.getNormalMatrix(m);
    const base = b.p.length / 3, col = C(o.col ?? 0xb89a7a), col2 = o.col2 ? C(o.col2) : col, gl = o.glaze ? C(o.glaze) : null, wob = o.wob ?? .02;
    let y0 = 1e9, y1 = -1e9; for (let i = 1; i < P.length; i += 3) { y0 = Math.min(y0, P[i]); y1 = Math.max(y1, P[i]); }
    const flip = m.determinant() < 0;
    for (let i = 0; i < P.length; i += 3) {
      const ly = P[i + 1]; _v.set(P[i], ly, P[i + 2]).applyMatrix4(m); _n.set(N[i], N[i + 1], N[i + 2]).applyMatrix3(_m3).normalize();
      if (wob) { const q = noise3(_v.x * 1.1, _v.y * 1.1, _v.z * 1.1) * wob + noise3(_v.x * 3.7, _v.y * 3.7, _v.z * 3.7) * wob * .35; _v.addScaledVector(_n, q); }
      b.p.push(_v.x, _v.y, _v.z); b.n.push(_n.x, _n.y, _n.z);
      const t = (ly - y0) / ((y1 - y0) || 1); _c.copy(col2).lerp(col, clamp(t * 1.4)); b.c.push(_c.r, _c.g, _c.b);
      if (gl) { const a = o.glazeY ? clamp(.5 + .5 * (ly - o.glazeY[1]) / (Math.abs(o.glazeY[0] - o.glazeY[1]) || 1) * Math.sign(o.glazeY[0] - o.glazeY[1] || 1), .01, 1) : 1; b.g.push(gl.r, gl.g, gl.b, a); } else b.g.push(0, 0, 0, 0);
      b.s.push(o.rings || 0, o.win || 0, o.em || 0, o.swayY ? Math.max(0, (ly - y0)) * o.swayY : o.swayDown ? Math.max(0, y1 - ly) * o.swayDown : (o.sway || 0));
      let u = 0, v = 0; if (uvY && o.band) for (const q of o.band) if (ly >= q.y0 && ly <= q.y1) { u = uvY[i / 3 * 2] * (q.rep || 1); v = (q.row + (ly - q.y0) / (q.y1 - q.y0)) / 8; }
      b.t.push(u, v);
    }
    if (flip) for (let i = 0; i < I.length; i += 3) b.i.push(base + I[i], base + I[i + 2], base + I[i + 1]); else for (const i of I) b.i.push(base + i);
    this.tris += I.length / 3; return this;
  }
  geo(g, o) { const p = g.attributes.position.array, n = g.attributes.normal.array, i = g.index ? g.index.array : Array.from({ length: p.length / 3 }, (_, k) => k); return this.add(p, n, i, o); }

  // Something thrown on the wheel.
  lathe(prof, o = {}) {
    const seg = o.seg || 28, sq = o.sq || 0, P = [], N = [], I = [], U = [];
    if (o.band) { const add = []; for (const b of o.band) add.push(b.y0 + 1e-4, b.y1 - 1e-4, b.y0 - 1e-4, b.y1 + 1e-4); prof = prof.slice(); for (const y of add) { for (let i = 1; i < prof.length; i++) { const a = prof[i - 1], c = prof[i]; if (y > a[1] + 1e-5 && y < c[1] - 1e-5) { prof.splice(i, 0, [lerp(a[0], c[0], (y - a[1]) / (c[1] - a[1])), y]); break; } } } }
    const L = prof.length;
    for (let j = 0; j < L; j++) { const a = prof[Math.max(0, j - 1)], b = prof[Math.min(L - 1, j + 1)]; let nx = b[1] - a[1], ny = a[0] - b[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      for (let i = 0; i <= seg; i++) { const t = i / seg * TAU, c = Math.cos(t), s = Math.sin(t); let r = prof[j][0]; if (sq) r *= 1 + sq * .5 * (1 - Math.cos(4 * t)) * .3; P.push(c * r, prof[j][1], s * r); N.push(c * nx, ny, s * nx); U.push(i / seg, 0); } }
    for (let j = 0; j < L - 1; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; if (prof[j][0] > 1e-4 || prof[j + 1][0] > 1e-4) I.push(a, b, a + 1, a + 1, b, b + 1); }
    return this.add(P, N, I, o, U);
  }
  // A rolled coil along points; r may be number or function(t)
  tube(pts, r, o = {}) {
    const V = pts.map(p => p.isVector3 ? p : new THREE.Vector3(...p)), curve = V.length > 2 ? new THREE.CatmullRomCurve3(V, !!o.closed, 'catmullrom', .5) : new THREE.LineCurve3(V[0], V[1]);
    const n = o.n || Math.max(2, V.length * 5), seg = o.seg || 8, F = curve.computeFrenetFrames(n, !!o.closed), P = [], N = [], I = []; const fl = o.flat || 1;
    for (let j = 0; j <= n; j++) { const t = j / n, c = curve.getPointAt(t), R = typeof r === 'function' ? r(t) : r, nn = F.normals[j], bb = F.binormals[j];
      for (let i = 0; i < seg; i++) { const a = i / seg * TAU, x = Math.cos(a), y = Math.sin(a); const X = nn.x * x + bb.x * y, Y = nn.y * x + bb.y * y, Z = nn.z * x + bb.z * y; P.push(c.x + X * R, c.y + Y * R * fl, c.z + Z * R); N.push(X, Y, Z); } }
    for (let j = 0; j < n; j++) for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + (i + 1) % seg; I.push(a, b, a + seg, b, b + seg, a + seg); }
    if (!o.closed) for (const [j, s] of [[0, -1], [n, 1]]) { const c = curve.getPointAt(j / n), T = F.tangents[j], k = P.length / 3; P.push(c.x, c.y, c.z); N.push(T.x * s, T.y * s, T.z * s); for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + (i + 1) % seg; s > 0 ? I.push(a, b, k) : I.push(b, a, k); } }
    return this.add(P, N, I, o);
  }
  // Rounded slab, softened by hand: never a box.
  slab(w, h, d, o = {}) {
    const r = Math.min(o.r ?? .06, w / 2, h / 2, d / 2), nx = o.nx || Math.max(3, Math.min(10, Math.ceil(w / .7) + 2)), ny = o.ny || 3, nz = o.nz || Math.max(3, Math.min(10, Math.ceil(d / .7) + 2)), P = [], N = [], I = [];
    const tw = o.twist || 0, bend = o.bend || 0;
    const face = (ax, ay, az, U, V, nu, nv) => { const b0 = P.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = -1 + 2 * i / nu, v = -1 + 2 * j / nv; const q = [ax + U[0] * u + V[0] * v, ay + U[1] * u + V[1] * v, az + U[2] * u + V[2] * v];
      const e = t => { const k = Math.abs(t); return Math.sign(t) * (k > .999 ? 1 : k); }; const x = e(q[0]) * w / 2, y = e(q[1]) * h / 2, z = e(q[2]) * d / 2; const cx = clamp(x, -w / 2 + r, w / 2 - r), cy = clamp(y, -h / 2 + r, h / 2 - r), cz = clamp(z, -d / 2 + r, d / 2 - r); let a = x - cx, b = y - cy, c = z - cz, l = Math.hypot(a, b, c) || 1; a /= l; b /= l; c /= l;
      let X = cx + a * r, Y = cy + b * r + bend * (1 - (2 * cx / w) ** 2), Z = cz + c * r; if (tw) { const an = tw * X / w, ca = Math.cos(an), sa = Math.sin(an); [Y, Z] = [Y * ca - Z * sa, Y * sa + Z * ca]; } P.push(X, Y, Z); N.push(a, b, c); }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b0 + j * (nu + 1) + i, b = a + nu + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } };
    face(0, 0, 1, [1, 0, 0], [0, 1, 0], nx, ny); face(0, 0, -1, [-1, 0, 0], [0, 1, 0], nx, ny); face(1, 0, 0, [0, 0, -1], [0, 1, 0], nz, ny); face(-1, 0, 0, [0, 0, 1], [0, 1, 0], nz, ny); face(0, 1, 0, [1, 0, 0], [0, 0, -1], nx, nz); face(0, -1, 0, [1, 0, 0], [0, 0, 1], nx, nz);
    // pull the outer ring of vertices into the rounding
    return this.add(P, N, I, { wob: .025, ...o });
  }
  lump(r, o = {}) { // a thumbed ball
    const g = new THREE.IcosahedronGeometry(1, o.detail ?? 3), p = g.attributes.position.array, P = [], s = o.seed || 0, am = o.am ?? .22, sc = Array.isArray(r) ? r : [r, r, r];
    for (let i = 0; i < p.length; i += 3) { const k = 1 + am * noise3(p[i] * 1.6 + s, p[i + 1] * 1.6, p[i + 2] * 1.6) + am * .3 * noise3(p[i] * 4 + s, p[i + 1] * 4, p[i + 2] * 4); P.push(p[i] * k * sc[0], p[i + 1] * k * sc[1], p[i + 2] * k * sc[2]); }
    const key = new Map(), idx = [], Q = []; for (let i = 0; i < P.length; i += 3) { const k = P[i].toFixed(4) + P[i + 1].toFixed(4) + P[i + 2].toFixed(4); let j = key.get(k); if (j === undefined) { j = Q.length / 3; key.set(k, j); Q.push(P[i], P[i + 1], P[i + 2]); } idx.push(j); }
    const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); h.setIndex(idx); h.computeVertexNormals(); return this.geo(h, o);
  }
  shard(r, o = {}) { // broken piece of a plate: curved, thick, jagged
    const R = rng((o.seed || 1) * 7919), n = 5 + R.int(0, 3), P = [], N = [], I = [], th = o.th || r * .1, ring = []; let a = R() * 6; for (let i = 0; i < n; i++) { a += TAU / n * R.range(.65, 1.3); const q = r * R.range(.62, 1.1); ring.push([Math.cos(a) * q, Math.sin(a) * q]); }
    const cv = .28 / r, H = (x, z) => (x * x + z * z) * cv; const put = (x, y, z, nx, ny, nz) => { P.push(x, y, z); N.push(nx, ny, nz); return P.length / 3 - 1; };
    for (const s of [1, -1]) { const c = put(0, s * th / 2, 0, 0, s, 0), q = ring.map(([x, z]) => put(x, H(x, z) + s * th / 2, z, -x * cv * s, s, -z * cv * s)); for (let i = 0; i < n; i++) s > 0 ? I.push(c, q[(i + 1) % n], q[i]) : I.push(c, q[i], q[(i + 1) % n]); }
    for (let i = 0; i < n; i++) { const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % n], nx = bz - az, nz = -(bx - ax); const p = [put(ax, H(ax, az) + th / 2, az, nx, 0, nz), put(ax, H(ax, az) - th / 2, az, nx, 0, nz), put(bx, H(bx, bz) + th / 2, bz, nx, 0, nz), put(bx, H(bx, bz) - th / 2, bz, nx, 0, nz)]; I.push(p[0], p[2], p[1], p[2], p[3], p[1]); }
    // fix winding of rim if needed
    const k = I.length - 6; void k; return this.add(P, N, I, { wob: 0, kind: 'two', ...o });
  }
  build(scene, mats) { // -> THREE.Group
    const g = new THREE.Group(); g.name = 'static';
    for (const b of this.chunks.values()) {
      const q = new THREE.BufferGeometry(), F = (k, a, n) => q.setAttribute(k, new THREE.Float32BufferAttribute(a, n)), U8 = (k, a, n, mx = 1) => { const u = new Uint8Array(a.length); for (let i = 0; i < a.length; i++) u[i] = clamp(a[i] / mx) * 255; q.setAttribute(k, new THREE.BufferAttribute(u, n, true)); };
      F('position', b.p, 3); F('normal', b.n, 3); F('color', b.c, 3); U8('aGlaze', b.g, 4); F('aSurf', b.s, 4); F('aPat', b.t, 2); q.setIndex(b.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(b.i, 1) : new THREE.Uint16BufferAttribute(b.i, 1)); q.computeBoundingSphere();
      const me = new THREE.Mesh(q, mats[b.kind] || mats.clay); me.castShadow = b.kind !== 'soft'; me.receiveShadow = true; me.matrixAutoUpdate = false; g.add(me);
      if (this.chunk < 1e5) { q.computeBoundingBox(); me.userData.box = q.boundingBox; me.userData.lod = [q, coarse(q, .14), coarse(q, .34)]; }
    }
    this.chunks.clear(); scene.add(g); return g;
  }
}
export function worldMats() { return { clay: clayMaterial({ see: 1 }), two: clayMaterial({ see: 1, side: THREE.DoubleSide }), soft: clayMaterial({ see: 1, side: THREE.DoubleSide, sway: 1, bump: .5 }) }; }
export { BAND };
