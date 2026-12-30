// What every opponent shares: life, being hit, walking, taking turns.
import { instance } from '../gfx/sculpt.js';
import { clamp, damp, dampA, wrapA, lerp, TAU, smooth } from '../core/math.js';
export class Enemy {
  constructor(game, model, x, z, o = {}) {
    this.game = game; this.rig = instance(model, { mat: { boil: 7, scale: o.texScale ?? 1.3 } }); this.u = this.rig.u; this.u.uNear.value = o.big ? 2.6 : 1.7; this.b = this.rig.b; game.level.scene.add(this.rig.group); this.x = x; this.z = z; this.y = game.level.floor(x, z); this.vx = this.vz = this.vy = 0; this.yaw = o.yaw ?? 0; this.scale = o.scale ?? 1; this.r = (o.r ?? .4) * this.scale; this.h = (o.h ?? 1) * this.scale; this.hp = this.maxHp = o.hp ?? 4; this.big = !!o.big; this.poise = o.poise ?? 0; this.alive = true; this.st = 'spawn'; this.t = 0; this.sq = 1; this.sqv = 0; this.home = [x, z]; this.seed = Math.random() * 99; this.cool = .5 + Math.random(); this.bits = o.bits ?? [0x6f7f86]; this.drop = o.drop ?? 1; this.grav = 18; this.speed = o.speed ?? 2.2; this.pose = {}; this.fl = 0; this.stun = 0; this.strafe = Math.random() < .5 ? 1 : -1; this.rig.group.scale.setScalar(this.scale);
  }
  go(s) { this.st = s; this.t = 0; }
  get p() { return this.game.player; }
  dist() { return Math.hypot(this.p.x - this.x, this.p.z - this.z); }
  aim() { return Math.atan2(this.p.x - this.x, this.p.z - this.z); }
  face(k, dt, a = this.aim()) { this.yaw = dampA(this.yaw, a, k, dt); }
  token() { // only so many may attack at once
    const a = this.game.level.enemies.filter(e => e !== this && e.alive && e.attacking).length; return a < Math.max(1, (this.game.level.def.tokens ?? 2) - (this.game.fails || 0)); }
  set(n, x = 0, y = 0, z = 0) { (this.pose[n] ||= [0, 0, 0]).splice(0, 3, x, y, z); }
  hit(dmg, dx, dz, o = {}) {
    if (!this.alive || this.st === 'spawn' && this.t < .2) return 'none'; const g = this.game; const r = this.onHit?.(dmg, dx, dz, o); if (r === 'block') return r; if (typeof r === 'number') dmg = r;
    this.hp -= dmg; this.fl = 1; this.sqv -= o.heavy ? 7 : 4; const cy = this.y + this.h * .6, px = this.x - dx * this.r * .7, pz = this.z - dz * this.r * .7; g.fx.spark(px, cy, pz, o.heavy ? 24 : 14, o.heavy ? 6.5 : 5, 0xffa040, { s: 1.35, vx: dx * 2, vz: dz * 2 }); g.fx.chunks(px, cy, pz, o.heavy ? 12 : 6, 3.4, this.bits, { s: 1.25, vx: dx * 2, vz: dz * 2 }); g.fx.boom(px, cy, pz, o.heavy ? 22 : 10); g.sfx(o.heavy ? 'hitHeavy' : 'hit', { x: this.x, z: this.z }); this.hurtSfx && g.sfx(this.hurtSfx, { x: this.x, z: this.z });
    const k = (o.push ?? 3) / (this.big ? 2.6 : 1); this.vx = dx * k; this.vz = dz * k; if (o.heavy && !this.big) this.vy = 2.6;
    if (this.hp <= 0) { this.die(dx, dz); return 'kill'; } if (!this.big || o.heavy && o.fire || (this.poiseD = (this.poiseD || 0) + dmg) >= this.poise) { this.poiseD = 0; if (this.st !== 'spawn') { this.go('hurt'); this.attacking = false; this.stun = o.heavy ? .65 : .34; } } return 'hit';
  }
  die(dx = 0, dz = 0) {
    this.alive = false; this.attacking = false; this.go('dead'); const g = this.game, s = this.scale; g.fx.chunks(this.x, this.y + this.h * .5, this.z, this.big ? 34 : 16, 4.2, this.bits, { s: 1.35 * s, vx: dx * 2, vz: dz * 2 }); g.fx.puff(this.x, this.y + .4, this.z, 7, 0xa8b0ac, { sp: 2, s: 1.2 * s, a: .28 }); g.fx.boom(this.x, this.y + .7, this.z, 26, 0xffb060); g.sfx(this.dieSfx || 'die', { x: this.x, z: this.z }); if (this.big) { g.hitstop(.16); g.slowmo(.3, .4); g.shake(.6); } for (let i = 0; i < this.drop; i++) g.mote(this.x, this.y + .6, this.z); g.stats.beaten++;
  }
  body(dt, k = 14) { // move, collide, fall, squash, pose
    const L = this.game.level, G = L.def; const nx = this.x + this.vx * dt, nz = this.z + this.vz * dt; const gh = L.floor(nx, nz, this.y + .3); if (gh > (this.minY ?? -.55) || this.st === 'spawn' || this.fly) { this.x = nx; this.z = nz; } else { this.vx *= -.2; this.vz *= -.2; }
    if (this.arena) { const dx = this.x - this.arena.x, dz = this.z - this.arena.z, d = Math.hypot(dx, dz), R = this.arena.r; if (d > R) { this.x = this.arena.x + dx / d * R; this.z = this.arena.z + dz / d * R; this.wall = true; } else this.wall = false; }
    const c = L.push(this, this.r, this.h); if (c) this.wall = true; for (const e of L.enemies) if (e !== this && e.alive && !this.noPush) { const dx = this.x - e.x, dz = this.z - e.z, d = Math.hypot(dx, dz) || .01, R = this.r + e.r + .1; if (d < R) { this.x += dx / d * (R - d) * .5; this.z += dz / d * (R - d) * .5; } }
    const P = this.p; if (!this.noPush && !P.dead && Math.abs(P.y - this.y) < 1) { const dx = P.x - this.x, dz = P.z - this.z, d = Math.hypot(dx, dz) || .01, R = this.r + P.r - .06; if (d < R && P.st !== 'roll') { P.x += dx / d * (R - d); P.z += dz / d * (R - d); } }
    this.vy -= this.grav * dt; this.y += this.vy * dt; const f = L.floor(this.x, this.z, this.y + .4); this.air = this.y > f + .02; if (this.y <= f) { if (this.vy < -3) { this.sqv += this.vy * .7; this.onLand?.(); } this.y = f; this.vy = 0; }
    this.anim(dt, k);
  }
  anim(dt, k = 14) {
    this.sqv += (1 - this.sq) * 260 * dt; this.sqv *= Math.exp(-11 * dt); this.sq = clamp(this.sq + this.sqv * dt, .55, 1.5); const s = this.scale, w = 1 / Math.sqrt(this.sq); const G = this.rig.group; G.position.set(this.x, this.y + (this.oy || 0), this.z); G.rotation.y = this.yaw; G.scale.set(s * w, s * this.sq, s * w); const e = 1 - Math.exp(-k * dt); for (const n in this.pose) { const p = this.pose[n], r = this.b[n].rotation; r.x += (p[0] - r.x) * e; r.y += (p[1] - r.y) * e; r.z += (p[2] - r.z) * e; }
    this.fl = Math.max(0, this.fl - dt * 7); this.u.uFlash.value = this.fl * .6;
  }
  touch(range, dmg = 1, o = {}) { const P = this.p; if (Math.hypot(P.x - this.x, P.z - this.z) < this.r + P.r + range && Math.abs(P.y - this.y) < 1.1 * this.scale) return P.hurt(dmg, this.x, this.z, o); return false; }
  update(dt) {
    this.t += dt; this.cool -= dt; const k = Math.exp(-(this.st === 'hurt' ? 5 : 8) * dt);
    if (this.st === 'dead') { this.u.uDissolve.value = clamp(this.t / .35); if (this.t > .35) { this.rig.group.visible = false; this.gone = true; } this.anim(dt); return; }
    if (this.st === 'hurt') { this.vx *= k; this.vz *= k; this.hurtPose?.(); if (this.t > this.stun) { this.go('idle'); this.cool = Math.min(this.cool, .5); } this.body(dt, 26); return; }
    this.think(dt);
  }
  dispose() { this.rig.group.removeFromParent(); this.rig.dispose(); }
}
