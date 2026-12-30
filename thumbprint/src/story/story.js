// Scenes. Written as small scripts that wait, move the camera, and always end the same way when skipped.
import * as THREE from 'three';
import { G } from '../gfx/clay.js';
import { clamp, lerp, inOut, outCubic, smooth } from '../core/math.js';
import { pictureTex, LINES } from './pictures.js';
import { intro, ending } from './scenes.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const POWER = [null, ['Fired', 'Right click: ember slam, 2 embers. +1 life'], ['Glazed', 'F: throw an ember, 1 ember. +1 life'], ['Gilded', 'Your third strike runs on ahead. +1 life']];
export class Story {
  constructor(g) { this.g = g; this.on = null; this.hold = 0; }
  picture(i) { return pictureTex(i); }
  abort() { if (this.on) { this.on = null; this.finish(); } }
  finish() { const g = this.g; g.shot = null; g.ui.cine(false); g.ui.caption(null); g.ui.sk.classList.add('hide'); g.player.auto = null; if (g.player.st === 'pose') g.player.st = 'move'; }
  run(gen, o = {}) { return new Promise(res => { this.abort(); if (typeof gen === 'function') gen = gen(); this.on = { it: gen, w: 0, res, skip: false, o }; this.hold = 0; this.g.ui.cine(true); if (o.skip !== false) this.g.ui.sk.classList.remove('hide'); }); }
  update(dt) {
    const S = this.on; if (!S || this.g.mode === 'pause') return; const I = this.g.input; if (S.o.skip !== false && !S.skip) { this.hold = I.held('Space', 'Escape') ? this.hold + dt : 0; if (this.hold > .45) { S.skip = true; } }
    let guard = 0; while (this.on === S && guard++ < 4000) { if (typeof S.w === 'number') { S.w -= dt; if (S.w > 0 && !S.skip) return; } else if (typeof S.w === 'function') { if (!S.w(S.skip ? 1e3 : dt)) { if (!S.skip) return; } } const r = S.it.next(); dt = 0; if (r.done) { this.on = null; this.finish(); S.res(S.skip); return; } S.w = r.value ?? 0; }
  }
  tween(d, f, ease = inOut) { let t = 0; f(0); return dt => { t += dt; f(ease(clamp(t / d))); return t >= d; }; }
  cam(p, l, fov = 42, o = {}) { this.g.shot = { p: V(...p), l: V(...l), fov, focus: Math.hypot(p[0] - l[0], p[1] - l[1], p[2] - l[2]), ...o }; }
  move(d, a, b, o = {}) { return this.tween(d, t => this.cam(a[0].map((v, i) => lerp(v, b[0][i], t)), a[1].map((v, i) => lerp(v, b[1][i], t)), lerp(a[2] ?? 42, b[2] ?? 42, t), o)); }
  // ---- plates
  async mend(L, q) {
    const g = this.g, P = g.player, me = this; g.mode = 'cine'; g.input.clear(); g.near = null; const f = [Math.sin(q.rot), Math.cos(q.rot)], c = [q.x + f[0] * 1.75, q.y + .5, q.z + f[1] * 1.75], t = [q.x, q.y - .04, q.z];
    await this.run(function* () { P.st = 'pose'; P.vx = P.vz = 0; const a = [g.cam.position.toArray(), g.camLook.toArray(), 50]; P.rig.g.visible = false; const px = P.x, pz = P.z; P.x = q.x + f[0] * .9 + f[1] * .95; P.z = q.z + f[1] * .9 - f[0] * .95; P.yaw = Math.atan2(q.x - P.x, q.z - P.z); g.sfx('mendPlate'); yield me.move(1.1, a, [c, t, 40], { dof: .35 }); yield me.tween(1.3, k => { q.mend = k; if (Math.random() < .5) g.fx.ember(q.x + (Math.random() - .5), q.y + (Math.random() - .5) * .8, q.z, { s: .03 }); }, x => outCubic(x)); q.mend = 1; g.fx.boom(q.x + f[0], q.y + .4, q.z + f[1], 5, 0xbfe0ff); g.sfx('plateDone'); g.ui.caption(LINES[q.pic]); yield 3.6; g.ui.caption(null); yield .3; P.x = px; P.z = pz; });
    q.mend = 1; q.act.on = false; g.save.add('plate' + q.pic); g.mode = 'play'; g.input.clear(); g.player.gain(2); g.ui.saved(); g.level.def.onPlate?.(g, q);
  }
  // ---- the big moment
  async lightKiln(L, k) {
    const g = this.g, P = g.player, me = this, n = L.def.id, s = Math.sin(k.rot), c = Math.cos(k.rot); const at = (f, r, y) => [k.x + s * f + c * r, k.y + y, k.z + c * f - s * r]; g.mode = 'cine'; g.input.clear(); g.near = null; k.act.on = false;
    await this.run(function* () {
      P.lock = null; const st = at(5.0, 0, 0); P.auto = { x: st[0], z: st[2], sp: .7 }; g.music.duck(.12); yield me.move(1.5, [g.cam.position.toArray(), g.camLook.toArray(), 50], [at(8.4, 2.4, 1.3), at(3, -.3, 1.4), 40]); P.x = st[0]; P.z = st[2]; P.auto = null; P.st = 'pose'; P.vx = P.vz = 0; P.yaw = Math.atan2(k.x - P.x, k.z - P.z); const R = P.rig, pose = q => { R.set('armR', -1.55 * q, 0, -.1); R.set('foreR', -.1, 0, 0); R.set('handR', 1.3 * q, 0, 0); R.set('chest', .25 * q, .3 * q, 0); R.set('head', -.15 * q, 0, 0); }; R.walkPose(0, 0); yield me.tween(.6, pose); yield .35; g.sfx('ignite'); const m = at(3.5, 0, 1.1); g.fx.spark(...m, 40, 5, 0xff9a3c, { up: 2 }); g.shake(.3); yield me.tween(1.1, q => { k.set(q * .75); }, x => x * x); g.sfx('kilnRoar'); g.music.stinger('kiln'); g.shake(.8); g.fx.boom(...m, 45); g.fx.ring(k.fx, k.y + .3, k.fz, 9, 0xff9a3c, { h: 1, d: .9 }); k.set(1); G.uWarmC.value.set(k.x, k.y, k.z);
      yield me.tween(5.2, q => { G.uWarmR.value = q * q * 95 + q * 8; const u = inOut(clamp(q * 1.15)); me.cam(at(lerp(8.4, 25, u), lerp(2.4, 9, u), lerp(1.3, 11, u)), at(lerp(3, -1, u), 0, lerp(1.4, k.h * .72, u)), lerp(40, 56, u), { dof: .3 }); if (Math.random() < .6) g.fx.ember(k.x + (Math.random() - .5) * 1.6, k.y + k.h, k.z + (Math.random() - .5) * 1.6, { s: .2, vy: 6, life: 3 }); }, x => x); G.uWarmR.value = 200;
      // into the fire
      me.cam(at(7.6, -2.2, 1.0), at(2.6, .1, 1.0), 40, { dof: .5 }); P.st = 'pose'; const inn = at(3.9, 0, 0); yield me.tween(1.9, q => { P.x = lerp(st[0], inn[0], q); P.z = lerp(st[2], inn[2], q); R.ph += .13; R.walkPose(.7, .016); R.set('armR', -.5, 0, -.2); }, x => x); g.sfx('fired'); R.g.visible = false; P.hidden = true; k.inner.i = 34; g.shake(.4); yield me.tween(.9, q => { P.x = inn[0]; k.set(1 + .35 * Math.sin(q * 9)); if (Math.random() < .9) g.fx.spark(...at(3.6, 0, 1), 4, 4, 0xffb050); }); k.set(1); P.rig.stage(n); P.powers = n; P.maxHp++; P.maxEmber++; P.hp = P.maxHp; P.ember = P.maxEmber; P.yaw = k.rot; P.hidden = false; R.u.uFlash.value = 1;
      me.cam(at(6.6, 2.7, 1.05), at(4.55, 0, .74), 38, { dof: .5 }); k.set(.42); k.inner.i = 9; g.fx.spark(...at(3.9, 0, .8), 40, 5, 0xffb050, { up: 1 }); const key = g.fx.light({ x: at(7.2, 2.2, 0)[0], y: k.y + 2.3, z: at(7.2, 2.2, 0)[2], color: 0xffe2c0, i: 14, r: 9, prio: 5 }); yield me.tween(1.5, q => { P.x = lerp(inn[0], st[0], q * .8); P.z = lerp(inn[2], st[2], q * .8); R.ph += .12; R.walkPose(.7, .016); R.u.uHeat.value = 1; if (Math.random() < .5) g.fx.ember(P.x, P.y + .6, P.z); }, x => x); g.sfx('power'); g.fx.boom(P.x, P.y + 1, P.z, 30, 0xffc060); g.fx.ring(P.x, P.y, P.z, 3, 0xffb050); R.squash(4); R.set('armR', -2.9, 0, -.3); R.set('armL', -2.5, 0, .5); R.set('handR', .6, 0, 0); R.set('chest', -.25, 0, 0); R.set('head', -.35, 0, 0); g.ui.note(...POWER[n], 5); g.ui.nt.classList.remove('hide'); yield 4.2; key.off = true; key.i = 0; g.save.add('kiln' + n);
    }, { skip: true });
    G.uWarmR.value = 200; k.set(1); P.hidden = false; P.powers = n; P.rig.stage(n); g.save.add('kiln' + n); g.music.duck(1); g.ui.hp(true); g.start(n + 1).then(() => { g.ui.nT = 0; g.ui.nt.classList.add('hide'); });
  }
  async newGame() { const g = this.g; await g.fade(1, .5); g.save.fresh(); g.player.ember = 3; g.ui.shownHints.clear(); g.ui.screen('cine'); await g.load(1); g.mode = 'cine'; g.music.play('intro'); g.audio.ambience('row'); await this.run(intro(this, g)); g.save.store(); G.uWarmR.value = 0; await g.start(1, null, { quick: true }); }
  async cont() { const g = this.g; if (g.save.d.won) { g.save.del(k => k.startsWith('4:')); } g.player.ember = Math.max(3, +g.save.d.ember || 0); await g.start(g.save.d.place, g.save.d.cp); }
  async menuScene() { const g = this.g; g.save.mute = false; await g.load(1); const L = g.level, P = g.player; P.rig.stage(0); P.st = 'pose'; P.place(1.6, -8.4, 2.5); P.st = 'pose'; P.x = 1.35; P.z = -9.2; const R = P.rig; R.y = -.2; R.set('legL', -1.5, 0, .2); R.set('legR', -1.5, 0, -.2); R.set('chest', .12, 0, 0); R.set('head', -.25, .3, 0); R.set('armL', -.6, 0, .2); R.set('foreL', -.5, 0, 0); R.set('armR', -.7, 0, -.1); R.set('foreR', -.7, 0, 0); g.shot = { p: V(3.9, 1.25, -4.6), l: V(.9, 1.35, -9.4), fov: 44, dof: .7, focus: 5.0 }; L.lamps.a.me.visible = false; L.lamps.a.flame.k = 0; L.lamps.a.li.i = 0; const t0 = g.time; L.upd.push(() => { if (!['menu', 'boot'].includes(g.mode)) return; const t = (g.time - t0) * .09; g.shot && g.shot.p.set(3.9 + Math.sin(t) * .5, 1.25 + Math.sin(t * .7) * .18, -4.6 + Math.cos(t) * .3); }); }
  ending() { return ending(this, this.g); }
}
