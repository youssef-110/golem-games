// Sculpts characters: soft shapes melted together (signed distances -> surface nets), one skin, bones inside.
import * as THREE from 'three';
import { clamp, noise3 } from '../core/math.js';
import { C } from './build.js';
import { clayMaterial } from './clay.js';

const len = Math.hypot;
/* prim: { b:bone, t:'ball'|'egg'|'limb'|'ring'|'slab', p:[x,y,z], q:[x,y,z] (limb end), r, r2, s:[sx,sy,sz], rot:[x,y,z], k:softness, op:'cut'|undefined, col, glaze, gf(0..1), rings, win, em, w (skin weight multiplier) } positions in model space at rest */
function dist(o, x, y, z) {
  if (o.t === 'limb') { const ax = o.p[0], ay = o.p[1], az = o.p[2], bx = o.q[0] - ax, by = o.q[1] - ay, bz = o.q[2] - az; const t = clamp(((x - ax) * bx + (y - ay) * by + (z - az) * bz) / (bx * bx + by * by + bz * bz)); return len(x - ax - bx * t, y - ay - by * t, z - az - bz * t) - (o.r + ((o.r2 ?? o.r) - o.r) * t); }
  x -= o.p[0]; y -= o.p[1]; z -= o.p[2];
  if (o.inv) { const e = o.inv.elements, X = e[0] * x + e[3] * y + e[6] * z, Y = e[1] * x + e[4] * y + e[7] * z, Z = e[2] * x + e[5] * y + e[8] * z; x = X; y = Y; z = Z; }
  if (o.t === 'egg') { const [a, b, c] = o.s, k0 = len(x / a, y / b, z / c), k1 = len(x / (a * a), y / (b * b), z / (c * c)); return k0 < 1e-4 ? -Math.min(a, b, c) : k0 * (k0 - 1) / k1; }
  if (o.t === 'ring') { const q = len(x, z) - o.r; return len(q, y) - o.r2; }
  if (o.t === 'slab') { const e = o.e ?? .03, a = Math.abs(x) - o.s[0] + e, b = Math.abs(y) - o.s[1] + e, c = Math.abs(z) - o.s[2] + e; return len(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - e; }
  return len(x, y, z) - o.r;
}
function field(prims, x, y, z) {
  let d = 1e3; for (const o of prims) { const e = o._e = dist(o, x, y, z), k = o.k ?? .06; if (o.op === 'cut') { const h = clamp(.5 - .5 * (d + e) / k); d = d + (-e - d) * h + k * h * (1 - h); } else { if (d > 900) { d = e; continue; } const h = clamp(.5 + .5 * (d - e) / k); d = d + (e - d) * h - k * h * (1 - h); } }
  return d;
}
export function sculpt(def) { // def: { bones:{name:[parent,[x,y,z]]}, prims, vox, lumpy }
  const prims = def.prims.map(o => { o = { t: 'ball', ...o }; if (o.rot) { o.inv = new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...o.rot))); } return o; });
  const vox = def.vox, bn = Object.keys(def.bones), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const o of prims) if (o.op !== 'cut') { const R = o.t === 'egg' || o.t === 'slab' ? Math.max(...o.s) * 1.05 : o.t === 'ring' ? o.r + o.r2 : Math.max(o.r, o.r2 || 0); for (const p of o.q ? [o.p, o.q] : [o.p]) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p[i] - R - vox * 2); hi[i] = Math.max(hi[i], p[i] + R + vox * 2); } }
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / vox) + 1), [nx, ny, nz] = n, D = new Float32Array(nx * ny * nz), am = def.lumpy || 0, id = (i, j, k) => (k * ny + j) * nx + i;
  // coarse skip: evaluate every cell only near the surface
  const st = 4, hd = vox * st * .87; for (let k = 0; k < nz; k += st) for (let j = 0; j < ny; j += st) for (let i = 0; i < nx; i += st) {
    const c = field(prims, lo[0] + (i + st / 2) * vox, lo[1] + (j + st / 2) * vox, lo[2] + (k + st / 2) * vox), far = Math.abs(c) > vox * st * 1.25 + am + .02;
    const near = far ? null : prims.filter(o => o._e < hd * 2.6 + (o.k ?? .06) + vox * st * 1.25 + am + .02); // shapes too far to touch this block change nothing
    for (let c2 = k; c2 < Math.min(nz, k + st); c2++) for (let b = j; b < Math.min(ny, j + st); b++) for (let a = i; a < Math.min(nx, i + st); a++) { if (far) { D[id(a, b, c2)] = c; continue; } const x = lo[0] + a * vox, y = lo[1] + b * vox, z = lo[2] + c2 * vox; D[id(a, b, c2)] = field(near, x, y, z) + (am ? am * noise3(x * (def.lf || 5), y * (def.lf || 5), z * (def.lf || 5)) : 0); }
  }
  const P = [], I = [], vid = new Int32Array(nx * ny * nz).fill(-1), v = new Float64Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0, sx = 0, sy = 0, sz = 0, c = 0; for (let q = 0; q < 8; q++) { const d = v[q] = D[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2 & 1))]; if (d < 0) m |= 1 << q; } if (m === 0 || m === 255) continue;
    for (const [a, b] of EDG) { if ((v[a] < 0) === (v[b] < 0)) continue; const t = v[a] / (v[a] - v[b]); sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; sz += (a >> 2 & 1) + ((b >> 2 & 1) - (a >> 2 & 1)) * t; c++; }
    vid[id(i, j, k)] = P.length / 3; P.push(lo[0] + (i + sx / c) * vox, lo[1] + (j + sy / c) * vox, lo[2] + (k + sz / c) * vox);
  }
  const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; f ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const s = D[id(i, j, k)] < 0;
    if (s !== D[id(i + 1, j, k)] < 0) quad(vid[id(i, j - 1, k - 1)], vid[id(i, j, k - 1)], vid[id(i, j, k)], vid[id(i, j - 1, k)], s);
    if (s !== D[id(i, j + 1, k)] < 0) quad(vid[id(i - 1, j, k - 1)], vid[id(i - 1, j, k)], vid[id(i, j, k)], vid[id(i, j, k - 1)], s);
    if (s !== D[id(i, j, k + 1)] < 0) quad(vid[id(i - 1, j - 1, k)], vid[id(i, j - 1, k)], vid[id(i, j, k)], vid[id(i - 1, j, k)], s); }
  const V = P.length / 3, N = new Float32Array(V * 3), col = new Float32Array(V * 3), gl = new Float32Array(V * 4), sf = new Float32Array(V * 4), si = new Uint16Array(V * 4), sw = new Float32Array(V * 4), e = vox * .8, soft = def.skin || vox * 2.2;
  for (const o of prims) { o._c = C(o.col ?? def.col ?? 0x8a7f78); o._g = C(o.glaze ?? def.glaze ?? 0x2f6f7a); }
  for (let i = 0; i < V; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; let dm = 1e9; for (const o of prims) { const q = dist(o, x, y, z); o._s = q; o._d = Math.abs(q); if (o.op !== 'cut') dm = Math.min(dm, o._d); } const near = prims.filter(o => o._s < (o.k ?? .06) + vox * 6 + am * 2 + .02); let a = field(near, x + e, y, z) - field(near, x - e, y, z), b = field(near, x, y + e, z) - field(near, x, y - e, z), c = field(near, x, y, z + e) - field(near, x, y, z - e), l = len(a, b, c) || 1; N[i * 3] = a / l; N[i * 3 + 1] = b / l; N[i * 3 + 2] = c / l;
    const wb = {}, R = [0, 0, 0], Gc = [0, 0, 0, 0], S = [0, 0, 0, 0]; let W = 0;
    for (const o of prims) { const w = Math.exp(-(o._d - dm) / soft) * (o.op === 'cut' ? (o.col !== undefined ? 1 : 0) * (o._d < vox * 1.6 ? 6 : 0) : 1); if (w < .004) continue; W += w; R[0] += o._c.r * w; R[1] += o._c.g * w; R[2] += o._c.b * w; Gc[0] += o._g.r * w; Gc[1] += o._g.g * w; Gc[2] += o._g.b * w; Gc[3] += (o.gf ?? def.gf ?? 0) * w; S[0] += (o.rings ?? def.rings ?? 0) * w; S[1] += (o.win || 0) * w; S[2] += (o.em || 0) * w; if (o.op !== 'cut') wb[o.b] = (wb[o.b] || 0) + w * (o.w ?? 1); }
    for (let q = 0; q < 3; q++) col[i * 3 + q] = R[q] / W; for (let q = 0; q < 4; q++) { gl[i * 4 + q] = Gc[q] / W; sf[i * 4 + q] = S[q] / W; }
    const top = Object.entries(wb).sort((p, q) => q[1] - p[1]).slice(0, 4); let t = 0; for (const q of top) t += q[1]; top.forEach((q, j) => { si[i * 4 + j] = Math.max(0, bn.indexOf(q[0])); sw[i * 4 + j] = q[1] / t; });
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aGlaze', new THREE.BufferAttribute(gl, 4)); g.setAttribute('aSurf', new THREE.BufferAttribute(sf, 4)); g.setAttribute('aPat', new THREE.BufferAttribute(new Float32Array(V * 2), 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setIndex(V > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
  return { geo: g, bones: def.bones, mat: def.mat || {} };
}
const EDG = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];

// A living copy: own bones, own material values. rig.b.name is the bone; rig.rest[name] its rest position.
export function instance(model, opts = {}) {
  const b = {}, list = [], rest = {}; let root; const grp = new THREE.Group();
  for (const [n, [par, p]] of Object.entries(model.bones)) { const o = b[n] = new THREE.Bone(); o.name = n; const q = par ? model.bones[par][1] : [0, 0, 0]; o.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); rest[n] = o.position.clone(); list.push(o); par ? b[par].add(o) : (root = o); }
  const mat = clayMaterial({ scale: 1.5, boil: 6, ...model.mat, ...opts.mat }), mesh = new THREE.SkinnedMesh(model.geo, mat);
  mesh.add(root); grp.add(mesh); grp.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(list)); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  return { group: grp, mesh, b, rest, u: mat.userData.u, mat, dispose() { mat.dispose(); mesh.skeleton.dispose(); } };
}
