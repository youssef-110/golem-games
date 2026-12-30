// Solid things: turned boxes (may slope) and round posts, in a grid. Plus the ground under everything.
import { clamp } from './core.js';
const CS = 6;
export class Solids {
  constructor() { this.grid = new Map(); this.all = []; this.moving = []; this.terrain = () => -5; }
  add(c) { c.top ??= c.y1; this.all.push(c); if (c.move) { this.moving.push(c); return c; } const r = c.r ?? Math.hypot(c.hx, c.hz); c.R = r; for (let i = Math.floor((c.x - r) / CS); i <= Math.floor((c.x + r) / CS); i++) for (let j = Math.floor((c.z - r) / CS); j <= Math.floor((c.z + r) / CS); j++) { const k = i * 65536 + j; let l = this.grid.get(k); if (!l) this.grid.set(k, l = []); l.push(c); } return c; }
  box(x, z, hx, hz, y0, y1, yaw = 0, o = {}) { return this.add({ x, z, hx, hz, y0, y1, yaw, c: Math.cos(yaw), s: Math.sin(yaw), ...o }); }
  cyl(x, z, r, y0, y1, o = {}) { return this.add({ x, z, r, y0, y1, ...o }); }
  // ramp from (x0,z0,y0) to (x1,z1,y1), width w
  ramp(x0, z0, y0, x1, z1, y1, w, th = .6) { const L = Math.hypot(x1 - x0, z1 - z0), yaw = Math.atan2(x1 - x0, z1 - z0); return this.box((x0 + x1) / 2, (z0 + z1) / 2, w / 2, L / 2, Math.min(y0, y1) - th, (y0 + y1) / 2, yaw, { sl: (y1 - y0) / L, top: Math.max(y0, y1) }); }
  near(x, z) { return this.grid.get(Math.floor(x / CS) * 65536 + Math.floor(z / CS)) || none; }
  topAt(c, x, z, pad) { if (c.off) return -99; const dx = x - c.x, dz = z - c.z; if (c.r !== undefined) { return dx * dx + dz * dz < (c.r + pad) * (c.r + pad) ? c.y1 : -99; } const lx = dx * c.c - dz * c.s, lz = dx * c.s + dz * c.c; if (Math.abs(lx) > c.hx + pad || Math.abs(lz) > c.hz + pad) return -99; return c.sl ? c.y1 + c.sl * clamp(lz, -c.hz, c.hz) : c.y1; }
  // highest thing one can stand on below y+step
  ground(x, z, y = 99, pad = 0) { let b = this.terrain(x, z), col = null; for (const L of [this.near(x, z), this.moving]) for (const c of L) { if (c.nowalk) continue; const t = this.topAt(c, x, z, pad); if (t > b && t <= y) { b = t; col = c; } } this.hit = col; return b; }
  // push an upright cylinder out of walls. returns true when something was touched
  push(p, r, h, step = .42) {
    let any = false; for (let it = 0; it < 2; it++) for (const L of [this.near(p.x, p.z), this.moving]) for (const c of L) {
      if (c.off || c.y0 >= p.y + h) continue; const dx = p.x - c.x, dz = p.z - c.z;
      if (c.r !== undefined) { if (c.y1 <= p.y + step) continue; const d = Math.hypot(dx, dz), m = c.r + r; if (d < m) { any = true; const k = d > 1e-4 ? m / d : 1; p.x = c.x + (d > 1e-4 ? dx : m) * k; p.z = c.z + dz * k; } continue; }
      const lx = dx * c.c - dz * c.s, lz = dx * c.s + dz * c.c; const top = c.sl ? c.y1 + c.sl * clamp(lz, -c.hz, c.hz) : c.y1; if (top <= p.y + step) continue;
      const qx = clamp(lx, -c.hx, c.hx), qz = clamp(lz, -c.hz, c.hz); let ex = lx - qx, ez = lz - qz, d = Math.hypot(ex, ez); if (d >= r) continue; any = true; let nx, nz;
      if (d > 1e-5) { nx = qx + ex / d * r; nz = qz + ez / d * r; } else { const a = c.hx - Math.abs(lx), b = c.hz - Math.abs(lz); if (a < b) { nx = Math.sign(lx || 1) * (c.hx + r); nz = lz; } else { nz = Math.sign(lz || 1) * (c.hz + r); nx = lx; } }
      p.x = c.x + nx * c.c + nz * c.s; p.z = c.z - nx * c.s + nz * c.c;
    } return any;
  }
  ceil(x, y0, y1, z) { for (const c of this.near(x, z)) if (!c.off && c.y0 > y0 && c.y0 < y1 && this.topAt(c, x, z, 0) > -90) return c.y0; return 99; }
  inside(x, y, z, pad = .1) { if (y < this.terrain(x, z) + pad) return true; for (const L of [this.near(x, z), this.moving]) for (const c of L) if (!c.nocam && y > c.y0 - pad) { const t = this.topAt(c, x, z, pad); if (y < t + pad) return true; } return false; }
  // how far a ball can go from a to b (0..1)
  ray(a, b, pad = .2, st = .22) { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L = Math.hypot(dx, dy, dz), n = Math.ceil(L / st); for (let i = 1; i <= n; i++) { const t = i / n; if (this.inside(a.x + dx * t, a.y + dy * t, a.z + dz * t, pad)) return Math.max(0, (i - 1) / n); } return 1; }
  heightAll(x, z, lvl) { let b = this.terrain(x, z); for (const c of this.near(x, z)) { if (c.y0 > lvl + .15) continue; const t = this.topAt(c, x, z, 0); if (t > b) b = t; } return b; }
}
const none = [];
