// Teaches by doing: one short line when it is needed, never twice. And the ember that knows the way.
const K = s => `<b>${s}</b>`;
export class Tutor {
  constructor(g) { this.g = g; this.t = 0; this.walk = 0; this.look = 0; this.wT = 3; this.seen = new Set(); }
  start(id, cp) { this.t = 0; this.wT = 4; this.id = id; }
  say(id, t, d = 7) { if (this.seen.has(id)) return false; this.seen.add(id); this.g.ui.hint(id, t, d); return true; }
  goal() { const L = this.g.level; for (const q of L.def.route || []) { if (q.lamp) { const l = L.lamps[q.lamp]; if (l && !l.lit) return l; } else if (q.enc) { const e = L.encs[q.enc]; if (e && !e.done) return e; } else if (q.kiln) { if (!L.kilnO.lit) return { x: L.kilnO.act.x, z: L.kilnO.act.z }; } else if (q.boss) return { x: 0, z: 0 }; } return null; }
  update(dt) {
    const g = this.g, P = g.player, L = g.level, U = g.ui; if (g.mode !== 'play' || g.loading) return; this.t += dt; const id = g.place, fight = L.fight && L.enemies.length, busy = U.hT > 0 && !(fight && !this.seen.has('strike')) && !(fight && ['walk', 'jump', 'mend'].includes(U.hId));
    if (P.hp >= P.maxHp) U.unhint('mend'); if (this.walk > 2.2) U.unhint('walk'); if (!L.fight && !L.boss?.on) for (const h of ['strike', 'roll', 'slam', 'lock', 'toss']) U.unhint(h);
    if (Math.hypot(P.vx, P.vz) > 2) this.walk += dt;
    if (!busy) {
      if (id === 1) { if (this.t > 2.6 && this.walk < .8) this.say('walk', `${K('W')}${K('A')}${K('S')}${K('D')} walk, mouse looks around`, 6); else if (this.walk > 2.2 && !L.fight && g.save.d.time < 90) this.say('jump', `${K('Space')} jump. Deep water dissolves you.`, 5); }
      if (L.fight && L.enemies.length) { if (this.say('strike', `${K('Left click')} strike, three in a row`, 6)) return; if (g.stats.beaten >= 1 || L.fight.id !== 'e1') this.say('roll', `${K('Shift')} roll through a blow`, 5); }
      if (P.hp < P.maxHp && P.ember >= 3 && !L.fight) this.say('mend', `${K('R')} mend a crack with 3 embers`, 6);
      if (g.save.kilns >= 1 && P.ember >= 2 && L.fight && L.enemies.length) this.say('slam', `${K('Right click')} ember slam, 2 embers`, 6);
      if (g.save.kilns >= 2) { const f = Object.values(L.lamps).find(l => l.far && !l.lit && Math.hypot(l.x - P.x, l.z - P.z) < 15); if (f) this.say('far', `${K('F')} throw an ember. Some lamps are out of reach.`, 7); else if (L.fight && P.ember >= 1 && this.t > 25) this.say('toss', `${K('F')} throw an ember`, 5); }
      if (L.fight && L.fight.waves[L.fight.wave]?.some(q => /Big/.test(q[0]))) this.say('lock', `${K('Q')} keep your eyes on one enemy`, 5);
    }
    // the ember that knows the way
    this.wT -= dt; if (this.wT <= 0 && !L.fight && !L.boss?.on && P.st === 'move') { const q = this.goal(); this.wT = 5.5; if (q) { const dx = q.x - P.x, dz = q.z - P.z, d = Math.hypot(dx, dz); if (d > 7) { const w = { t: 0, upd: dt => { w.t += dt; const k = w.t / 1.9, s = 1 + k * 8, sw = Math.sin(k * 7) * .5; const x = P0[0] + dx / d * s - dz / d * sw, z = P0[1] + dz / d * s + dx / d * sw, y = Math.max(L.floor(x, z, 99), 0, y0 - 2) * .4 + y0 * .6 + 1.1 + Math.sin(k * 3.1) * .7; g.fx.ember(x, y, z, { vx: 0, vy: .1, vz: 0, s: .075, life: .7, g: 0 }); if (Math.random() < .3) g.fx.ember(x, y, z, { s: .03, life: 1 }); if (k >= 1) w.off = true; } }, P0 = [P.x, P.z], y0 = P.y; g.shots.push(w); } } }
  }
}
