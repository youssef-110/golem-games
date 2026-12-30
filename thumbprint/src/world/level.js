// A place: ground from soft pads and paths, things to stand on, things to bump into, fights, lamps, gates.
import * as THREE from 'three';
import { clamp, lerp, smooth, noise2, fbm2, rng } from '../core/math.js';
import { Batch, worldMats, C } from '../gfx/build.js';
import { G, clayMaterial } from '../gfx/clay.js';
import { makeWater } from '../gfx/water.js';

export class Level {
  constructor(def, game) {
    this.def = def; this.game = game; this.fx = game.fx; this.scene = new THREE.Group(); game.scene.add(this.scene);
    this.rand = rng(def.seed || def.id * 91); this.land = []; this.cols = []; this.plats = []; this.inter = []; this.lamps = {}; this.gates = {}; this.encs = {}; this.golds = {}; this.plates = {}; this.pots = []; this.upd = []; this.hazards = []; this.points = {}; this.solos = [];
    this.mats = worldMats(); this.b = new Batch(); this.enemies = [];
  }
  // ---- ground
  pad(x, z, r, h = .5, e = 2.6, o = {}) { this.land.push({ x, z, r, h, e, ...o }); return this; }
  path(ax, az, bx, bz, w = 2, h0 = .5, h1 = h0, e = 2.2, o = {}) { this.land.push({ ax, az, bx, bz, r: w, h0, h1, e, ...o }); return this; }
  rawGround(x, z) {
    let W = 0, H = 0, D = 1e9, E = 2.4; for (const p of this.land) {
      let d, h; if (p.ax !== undefined) { const vx = p.bx - p.ax, vz = p.bz - p.az, t = clamp(((x - p.ax) * vx + (z - p.az) * vz) / (vx * vx + vz * vz)); d = Math.hypot(x - p.ax - vx * t, z - p.az - vz * t) - p.r; h = lerp(p.h0, p.h1, t); } else { d = Math.hypot(x - p.x, z - p.z) - p.r; h = p.h; }
      d += noise2(x * .33, z * .33) * .55 * (p.wob ?? 1); if (d < D) { D = d; } const w = Math.exp(-Math.max(d, -2.5) * (p.k ?? 2.2)); W += w; H += h * w; E += (p.e - E) * w / W;
    }
    const bed = this.def.bed ?? -2.2; if (W < 1e-7) return { h: bed, d: D }; H /= W; const t = smooth(0, E, D); let h = lerp(H, bed, t); h += fbm2(x * .22, z * .22, 3) * (this.def.rough ?? .16) + noise2(x * 1.1, z * 1.1) * .03; if (this.def.shape) h = this.def.shape(x, z, h, D); return { h, d: D };
  }
  bakeGround() {
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; const M = this.def.margin ?? 16; for (const p of this.land) for (const [x, z] of p.ax !== undefined ? [[p.ax, p.az], [p.bx, p.bz]] : [[p.x, p.z]]) { x0 = Math.min(x0, x - p.r - M); x1 = Math.max(x1, x + p.r + M); z0 = Math.min(z0, z - p.r - M); z1 = Math.max(z1, z + p.r + M); }
    const S = Math.max(x1 - x0, z1 - z0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, N = this.N = Math.min(300, Math.ceil(S / .5)) + 1, c = this.cell = S / (N - 1); this.ox = cx - S / 2; this.oz = cz - S / 2; this.size = S; this.cen = [cx, cz];
    const H = this.H = new Float32Array(N * N), D = new Float32Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = this.rawGround(this.ox + i * c, this.oz + j * c); H[j * N + i] = q.h; D[j * N + i] = q.d; }
    const P = [], Nn = [], col = [], gl = [], sf = [], I = [], id = new Int32Array(N * N).fill(-1), bed = this.def.bed ?? -2.2, f = this.def.ground;
    const near = (i, j) => H[j * N + i] > bed + .5; const need = new Uint8Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (near(i, j)) for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const x = i + a, y = j + b; if (x >= 0 && y >= 0 && x < N && y < N) need[y * N + x] = 1; }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i; if (!need[k]) continue; id[k] = P.length / 3; const x = this.ox + i * c, z = this.oz + j * c, h = H[k]; const hx = H[j * N + Math.min(N - 1, i + 1)] - H[j * N + Math.max(0, i - 1)], hz = H[Math.min(N - 1, j + 1) * N + i] - H[Math.max(0, j - 1) * N + i], l = Math.hypot(hx, 2 * c, hz); P.push(x, h, z); Nn.push(-hx / l, 2 * c / l, -hz / l); const r = f(x, z, h, D[k], 2 * c / l); const q = C(r.col); col.push(q.r, q.g, q.b); if (r.glaze !== undefined) { const g = C(r.glaze); gl.push(g.r, g.g, g.b, r.gf ?? .6); } else gl.push(0, 0, 0, 0); sf.push(0, 0, r.em || 0, 0); }
    for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) { const a = id[j * N + i], b = id[j * N + i + 1], d = id[(j + 1) * N + i], e = id[(j + 1) * N + i + 1]; if (a < 0 || b < 0 || d < 0 || e < 0) continue; (i + j) % 2 ? I.push(a, d, b, b, d, e) : I.push(a, d, e, a, e, b); }
    const g = new THREE.BufferGeometry(), F = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); F('position', P, 3); F('normal', Nn, 3); F('color', col, 3); F('aGlaze', gl, 4); F('aSurf', sf, 4); F('aPat', new Float32Array(P.length / 3 * 2), 2); g.setIndex(I);
    this.gmat = clayMaterial({ scale: this.def.groundScale ?? .3, bump: 1.25, key: 'g' }); const m = new THREE.Mesh(g, this.gmat); m.receiveShadow = true; m.castShadow = !!this.def.groundShadow; this.scene.add(m); this.terrain = m;
    const T = new Float32Array(N * N); T.set(H); const hf = new Uint16Array(N * N); for (let i = 0; i < T.length; i++) hf[i] = THREE.DataUtils.toHalfFloat(T[i]); const tx = new THREE.DataTexture(hf, N, N, THREE.RedFormat, THREE.HalfFloatType); tx.magFilter = tx.minFilter = THREE.LinearFilter; tx.needsUpdate = true; this.htex = tx;
  }
  ground(x, z) { const N = this.N, u = (x - this.ox) / this.cell, v = (z - this.oz) / this.cell; if (u < 0 || v < 0 || u >= N - 1 || v >= N - 1) return this.def.bed ?? -2.2; const i = u | 0, j = v | 0, a = u - i, b = v - j, H = this.H, k = j * N + i; return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + N] * (1 - a) + H[k + N + 1] * a) * b; }
  slope(x, z) { const e = .3; return [(this.ground(x + e, z) - this.ground(x - e, z)) / (2 * e), (this.ground(x, z + e) - this.ground(x, z - e)) / (2 * e)]; }
  // ---- things to stand on: { x,z,rot,hx,hz | r, y, h1?(ramp end height along +z) }
  platform(p) { p = { rot: 0, vx: 0, vy: 0, vz: 0, th: .3, ...p }; p.c = Math.cos(p.rot); p.s = Math.sin(p.rot); this.plats.push(p); return p; }
  platTop(p, x, z, pad = 0) { const dx = x - p.x, dz = z - p.z; if (p.r) return dx * dx + dz * dz < (p.r + pad) ** 2 ? p.y : null; const u = dx * p.c - dz * p.s, v = dx * p.s + dz * p.c; if (Math.abs(u) > p.hx + pad || Math.abs(v) > p.hz + pad) return null; return p.y1 !== undefined ? lerp(p.y, p.y1, clamp(v / p.hz * .5 + .5)) + (p.arch || 0) * (1 - (v / p.hz) ** 2) : p.y + (p.arch || 0) * (1 - (v / p.hz) ** 2); }
  floor(x, z, y = 1e9, out) { let g = this.ground(x, z), w = null; for (const p of this.plats) { if (p.off) continue; const t = this.platTop(p, x, z); if (t !== null && t <= y + .42 && t > g) { g = t; w = p; } } if (out) out.p = w; return g; }
  circle(x, z, r, y0 = -9, y1 = 99, o = {}) { const c = { x, z, r, y0, y1, ...o }; this.cols.push(c); return c; }
  box(x, z, hx, hz, rot = 0, y0 = -9, y1 = 99, o = {}) { const c = { x, z, hx, hz, c: Math.cos(rot), s: Math.sin(rot), y0, y1, br: Math.hypot(hx, hz), ...o }; this.cols.push(c); return c; }
  push(a, r, h = 1) { // slide a body out of everything solid; returns true when something was hit
    let hit = false; for (const c of this.cols) { if (c.off || a.y > c.y1 - .05 || a.y + h < c.y0) continue; const dx = a.x - c.x, dz = a.z - c.z;
      if (c.r) { const R = c.r + r, d2 = dx * dx + dz * dz; if (d2 < R * R) { const d = Math.sqrt(d2) || .001; a.x = c.x + dx / d * R; a.z = c.z + dz / d * R; hit = c; } }
      else { if (dx * dx + dz * dz > (c.br + r) ** 2) continue; const u = dx * c.c - dz * c.s, v = dx * c.s + dz * c.c; const qx = clamp(u, -c.hx, c.hx), qz = clamp(v, -c.hz, c.hz); let ex = u - qx, ez = v - qz; const d = Math.hypot(ex, ez); if (d > r) continue; let nu = u, nv = v; if (d > 1e-5) { nu = qx + ex / d * r; nv = qz + ez / d * r; } else if (c.hx - Math.abs(u) < c.hz - Math.abs(v)) nu = Math.sign(u || 1) * (c.hx + r); else nv = Math.sign(v || 1) * (c.hz + r); a.x = c.x + nu * c.c + nv * c.s; a.z = c.z - nu * c.s + nv * c.c; hit = c; } }
    return hit;
  }
  ray(ox, oy, oz, dx, dy, dz, max, pad = .25) { const M = Math.min(max, 2.7); // walls are cut open in front of the golem, so the camera never has to come nearer than M
    // camera: how far until something solid
    for (let t = .3; t <= max; t += .16) { const x = ox + dx * t, y = oy + dy * t, z = oz + dz * t; if (y < Math.max(this.ground(x, z), .05) + .3) return Math.max(.3, t - .2); for (const c of this.cols) { if (c.off || c.thin || y > c.y1 || y < c.y0) continue; const a = x - c.x, b = z - c.z; if (c.r) { if (a * a + b * b < (c.r + pad) ** 2) return Math.max(M, t - .2); } else if (a * a + b * b < (c.br + pad) ** 2 && Math.abs(a * c.c - b * c.s) < c.hx + pad && Math.abs(a * c.s + b * c.c) < c.hz + pad) return Math.max(M, t - .2); } } return max;
  }
  // ---- separate moving pieces
  solo(x, y, z, rot, fn, o = {}) { const b = new Batch(1e6); fn(b); const mats = { clay: clayMaterial({ see: 1, scale: o.scale ?? .42 }), two: null, soft: null }; mats.two = clayMaterial({ see: 1, side: THREE.DoubleSide, scale: o.scale ?? .42 }); mats.soft = mats.two; const g = b.build(this.scene, mats); g.position.set(x, y, z); g.rotation.y = rot; for (const m of g.children) m.matrixAutoUpdate = true; g.userData.set = (k, v) => { mats.clay.userData.u[k].value = v; mats.two.userData.u[k].value = v; }; this.solos.push(mats); return g; }
  light(x, y, z, color, i, r, o = {}) { return this.fx.light({ x, y, z, color, i, r, ...o }); }
  interact(o) { o = { r: 1.7, on: true, y: this.ground?.(o.x, o.z) ?? 0, ...o }; this.inter.push(o); return o; }
  finish() {
    this.static = this.b.build(this.scene, this.mats); const w = this.def.water;
    if (w !== null) { this.water = makeWater({ heightTex: this.htex, size: this.size, center: this.cen, ...w }); this.scene.add(this.water.mesh); this.fx.water = this.water; } else this.fx.water = null;
    this.fx.level = this;
  }
  update(dt) { for (const u of this.upd) u(dt); }
  dispose() { this.game.scene.remove(this.scene); for (const m of [...(this.static?.children || []), ...(this.loose || [])]) m.userData.lod?.forEach(q => q.dispose()); this.scene.traverse(o => { o.geometry?.dispose(); if (o.material) for (const m of [].concat(o.material)) m.dispose?.(); }); this.water?.dispose(); this.htex?.dispose(); }
}
