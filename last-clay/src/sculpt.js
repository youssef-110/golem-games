// Characters are sculpted, not assembled: soft blobs are pressed together (signed distances), skinned with a mesh
// (surface nets) and bound to bones by which blob is nearest. Dents, eye holes and thumb prints are carved out.
import * as THREE from 'three';
import { clamp, noise3 } from './core.js';
const _q = new THREE.Quaternion(), _e = new THREE.Euler();
function prep(p) {
  const o = { ...p }; o.k = p.k ?? .08;
  if (p.rot) { const m = new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(_q.setFromEuler(_e.set(...p.rot, 'YXZ')).invert())); o.m = m.elements; }
  // rough bounds for skipping
  if (p.t === 'c') { o.bc = [(p.a[0] + p.b[0]) / 2, (p.a[1] + p.b[1]) / 2, (p.a[2] + p.b[2]) / 2]; o.br = Math.hypot(p.a[0] - p.b[0], p.a[1] - p.b[1], p.a[2] - p.b[2]) / 2 + Math.max(p.ra, p.rb ?? p.ra); }
  else if (p.t === 'o') { o.bc = p.c; o.br = p.R + p.r; } else { o.bc = p.c; o.br = Math.hypot(...p.r); }
  return o;
}
function dist(o, x, y, z) {
  if (o.t === 'c') { const ax = o.a[0], ay = o.a[1], az = o.a[2], bx = o.b[0] - ax, by = o.b[1] - ay, bz = o.b[2] - az; x -= ax; y -= ay; z -= az; const h = clamp((x * bx + y * by + z * bz) / (bx * bx + by * by + bz * bz + 1e-9)); return Math.hypot(x - bx * h, y - by * h, z - bz * h) - (o.ra + ((o.rb ?? o.ra) - o.ra) * h); }
  x -= o.c[0]; y -= o.c[1]; z -= o.c[2];
  if (o.m) { const m = o.m, a = m[0] * x + m[3] * y + m[6] * z, b = m[1] * x + m[4] * y + m[7] * z, c = m[2] * x + m[5] * y + m[8] * z; x = a; y = b; z = c; }
  if (o.t === 'o') { const q = Math.hypot(x, z) - o.R; return Math.hypot(q, y) - o.r; } // ring lying flat (axis y)
  if (o.t === 'b') { const e = o.e ?? .05, a = Math.abs(x) - o.r[0] + e, b = Math.abs(y) - o.r[1] + e, c = Math.abs(z) - o.r[2] + e; return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - e; }
  const rx = o.r[0], ry = o.r[1], rz = o.r[2], k0 = Math.hypot(x / rx, y / ry, z / rz), k1 = Math.hypot(x / (rx * rx), y / (ry * ry), z / (rz * rz)); return k1 < 1e-9 ? -Math.min(rx, ry, rz) : k0 * (k0 - 1) / k1;
}
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
const smax = (a, b, k) => -smin(-a, -b, k);
export function sculpt(prims, { res = .04, pad = .12, rough = .008, rf = 9, bones = 1 } = {}) {
  const ps = prims.map(prep); let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const p of ps) if (!p.sub) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p.bc[i] - p.br); hi[i] = Math.max(hi[i], p.bc[i] + p.br); }
  lo = lo.map(x => x - pad); hi = hi.map(x => x + pad); const n = hi.map((h, i) => Math.ceil((h - lo[i]) / res) + 1), [nx, ny, nz] = n, F = new Float32Array(nx * ny * nz);
  const f = (x, y, z) => { let d = 1e3; for (const p of ps) { const far = Math.hypot(x - p.bc[0], y - p.bc[1], z - p.bc[2]) - p.br; if (far > p.k + .15 && far > d) continue; if (p.sub) { if (far > p.k) continue; d = smax(d, -dist(p, x, y, z), p.k); } else d = smin(d, dist(p, x, y, z), p.k); } return d + (rough && Math.abs(d) < .3 ? rough * noise3(x * rf, y * rf, z * rf) : 0); };
  // coarse skip: evaluate every cell only near surface
  const st = 4, skip = new Set(); for (let k = 0; k < nz; k += st) for (let j = 0; j < ny; j += st) for (let i = 0; i < nx; i += st) { const d = f(lo[0] + (i + 1.5) * res, lo[1] + (j + 1.5) * res, lo[2] + (k + 1.5) * res); const s = Math.abs(d) > res * 6.5; for (let c = k; c < Math.min(nz, k + st); c++) for (let b = j; b < Math.min(ny, j + st); b++) for (let a = i; a < Math.min(nx, i + st); a++) F[a + nx * (b + ny * c)] = s ? d : f(lo[0] + a * res, lo[1] + b * res, lo[2] + c * res); }
  const pos = [], idx = [], id = new Int32Array(nx * ny * nz).fill(-1), at = (a, b, c) => a + nx * (b + ny * c);
  for (let c = 0; c < nz - 1; c++) for (let b = 0; b < ny - 1; b++) for (let a = 0; a < nx - 1; a++) {
    let mask = 0; const o = at(a, b, c), g = []; for (let i = 0; i < 8; i++) { const q = F[at(a + (i & 1), b + (i >> 1 & 1), c + (i >> 2 & 1))]; g.push(q); if (q < 0) mask |= 1 << i; } if (mask === 0 || mask === 255) continue;
    let x = 0, y = 0, z = 0, m = 0; const E = (i, j) => { if ((g[i] < 0) === (g[j] < 0)) return; const t = g[i] / (g[i] - g[j]); x += (i & 1) + ((j & 1) - (i & 1)) * t; y += (i >> 1 & 1) + ((j >> 1 & 1) - (i >> 1 & 1)) * t; z += (i >> 2 & 1) + ((j >> 2 & 1) - (i >> 2 & 1)) * t; m++; };
    E(0, 1); E(2, 3); E(4, 5); E(6, 7); E(0, 2); E(1, 3); E(4, 6); E(5, 7); E(0, 4); E(1, 5); E(2, 6); E(3, 7);
    id[o] = pos.length / 3; pos.push(lo[0] + (a + x / m) * res, lo[1] + (b + y / m) * res, lo[2] + (c + z / m) * res);
  }
  const quad = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; fl ? idx.push(a, b, c, a, c, d) : idx.push(a, c, b, a, d, c); };
  for (let c = 1; c < nz - 1; c++) for (let b = 1; b < ny - 1; b++) for (let a = 1; a < nx - 1; a++) { const s = F[at(a, b, c)] < 0;
    if (s !== F[at(a + 1, b, c)] < 0) quad(id[at(a, b - 1, c - 1)], id[at(a, b, c - 1)], id[at(a, b, c)], id[at(a, b - 1, c)], s);
    if (s !== F[at(a, b + 1, c)] < 0) quad(id[at(a - 1, b, c - 1)], id[at(a - 1, b, c)], id[at(a, b, c)], id[at(a, b, c - 1)], s);
    if (s !== F[at(a, b, c + 1)] < 0) quad(id[at(a - 1, b - 1, c)], id[at(a, b - 1, c)], id[at(a, b, c)], id[at(a - 1, b, c)], s); }
  const N = pos.length / 3, nor = new Float32Array(N * 3), col = new Uint8Array(N * 3), mat = new Uint8Array(N * 4), si = new Uint8Array(N * 4), sw = new Float32Array(N * 4), e = res * .6, W = new Float32Array(bones);
  for (let i = 0; i < N; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; let a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(a, b, c) || 1; nor[i * 3] = a / l; nor[i * 3 + 1] = b / l; nor[i * 3 + 2] = c / l;
    let cw = 0, r = 0, g = 0, bl = 0, gl = 0, em = 0; W.fill(0);
    for (const p of ps) { const d = Math.abs(dist(p, x, y, z)); if (p.sub && !p.col) continue; const w = Math.exp(-d * (p.sub ? 70 : p.cs || 45)) * (p.sub ? 1.6 : 1) * (p.w || 1); if (p.col) { cw += w; r += p.col[0] * w; g += p.col[1] * w; bl += p.col[2] * w; gl += (p.g || 0) * w; em += (p.e || 0) * w; } if (!p.sub) W[p.bone || 0] += Math.exp(-d * (p.bs || 26)); }
    if (cw < 1e-9) cw = 1e-9; r /= cw; g /= cw; bl /= cw; col[i * 3] = Math.sqrt(r) * 255; col[i * 3 + 1] = Math.sqrt(g) * 255; col[i * 3 + 2] = Math.sqrt(bl) * 255; mat[i * 4] = clamp(gl / cw) * 255; mat[i * 4 + 1] = clamp(em / cw / 8) * 255;
    let tot = 0; const top = []; for (let k = 0; k < 4; k++) { let bi = 0, bw = -1; for (let j = 0; j < bones; j++) if (W[j] > bw && !top.includes(j)) { bw = W[j]; bi = j; } if (bw < 0) bw = 0; top.push(bi); si[i * 4 + k] = bi; sw[i * 4 + k] = bw; tot += bw; } for (let k = 0; k < 4; k++) sw[i * 4 + k] /= tot || 1;
  }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); G.setAttribute('color', new THREE.BufferAttribute(col, 3, true)); G.setAttribute('aMat', new THREE.BufferAttribute(mat, 4, true)); if (bones > 1) { G.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); G.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); } G.setIndex(idx); return G;
}
// Joins rigid dressed parts [geo, bone, Matrix4] to a skinned geometry
export function graft(base, parts) {
  const all = [[base, null, null], ...parts]; let N = 0, I = 0; for (const [g] of all) { N += g.attributes.position.count; I += g.index.count; }
  const P = new Float32Array(N * 3), Q = new Float32Array(N * 3), C = new Uint8Array(N * 3), M = new Uint8Array(N * 4), S = new Uint8Array(N * 4), W = new Float32Array(N * 4), X = new Uint32Array(I), v = new THREE.Vector3(), nm = new THREE.Matrix3(); let o = 0, q = 0;
  for (const [g, bone, m] of all) { const c = g.attributes.position.count; if (bone === null) { P.set(g.attributes.position.array, o * 3); Q.set(g.attributes.normal.array, o * 3); S.set(g.attributes.skinIndex.array, o * 4); W.set(g.attributes.skinWeight.array, o * 4); } else { nm.getNormalMatrix(m); for (let i = 0; i < c; i++) { v.fromBufferAttribute(g.attributes.position, i).applyMatrix4(m); P.set([v.x, v.y, v.z], (o + i) * 3); v.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(nm).normalize(); Q.set([v.x, v.y, v.z], (o + i) * 3); S[(o + i) * 4] = bone; W[(o + i) * 4] = 1; } } C.set(g.attributes.color.array, o * 3); M.set(g.attributes.aMat.array, o * 4); const ix = g.index.array; for (let i = 0; i < ix.length; i++) X[q++] = ix[i] + o; o += c; }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(Q, 3)); G.setAttribute('color', new THREE.BufferAttribute(C, 3, true)); G.setAttribute('aMat', new THREE.BufferAttribute(M, 4, true)); G.setAttribute('skinIndex', new THREE.BufferAttribute(S, 4)); G.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); G.setIndex(new THREE.BufferAttribute(X, 1)); return G;
}
// Skeleton: defs = [[name, parentName|null, [x,y,z] in model space], ...]
export class Rig {
  constructor(defs, geo, mat) {
    this.b = {}; this.rest = {}; const list = [], abs = {};
    for (const [n, par, p] of defs) { const b = new THREE.Bone(); b.name = n; abs[n] = p; const q = par ? abs[par] : [0, 0, 0]; b.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); this.rest[n] = b.position.clone(); if (par) this.b[par].add(b); this.b[n] = b; list.push(b); }
    this.mesh = new THREE.SkinnedMesh(geo, mat); for (let i = 0; i < defs.length; i++) if (!defs[i][1]) this.mesh.add(list[i]); this.root = list[0]; this.mesh.updateMatrixWorld(true); this.mesh.bind(new THREE.Skeleton(list)); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
  }
}
export const boneIndex = defs => Object.fromEntries(defs.map((d, i) => [d[0], i]));
