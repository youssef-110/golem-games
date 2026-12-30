// IV. The Pit: where the clay was dug, and where the gate gave way.
import { M4, C, throwProfile, BAND } from '../gfx/build.js';
import { stones, planks, reeds, pot, bowlBoat, bottleKiln } from './props.js';
import { noise2, smooth, lerp, TAU } from '../core/math.js';
import { First } from '../actors/first.js';
import { bossIntro } from '../story/scenes.js';
const slate = C(0x49525a), pale = C(0x7d7a72), rust = C(0x6b4435), deep = C(0x232b30);
export default {
  id: 4, name: 'The Pit', sub: 'Where the clay was dug', bed: -3, tokens: 1, spawn: [0, 42, Math.PI], music: 'pit', camD: 6.0, camFight: 2.4, lockPitch: .2, fov: 58, rough: .2,
  sky: { top: 0x0a0f22, mid: 0x25304c, hor: 0x6a4a4e, moonS: .05, cloud: 1, moon: [.42, .32, -.85], moonC: 0xe8d8c8 }, fog: { col: 0x232a3e, col2: 0x7a5a58, d: .016, h: .11 }, light: { moon: 0xb8c4ea, mi: 2.7, sky: 0x55648c, gnd: 0x2c2226, hi: 1.05, env: .7 }, rim: 0x7a88b8, water: { col: 0x2c3a44, deep: 0x0c1118, foam: 0xaab4b4 }, face: { a: Math.PI },
  route: [[0, 33], { lamp: 'a' }, [0, 20], [0, 13.2], { boss: 1 }],
  ground(x, z, h, d, ny) { const r = Math.hypot(x, z), n = noise2(x * .6, z * .6), c = slate.clone().lerp(pale, .5 + .5 * n); const a = Math.atan2(x, z); if (r < 18) { c.lerp(rust, .35 * smooth(.2, .9, Math.sin(r * 2.1 + n * 1.4) * .5 + .5)); c.multiplyScalar(1 - .35 * smooth(8, 5.8, r)); } if (h < .25) c.lerp(deep, smooth(.25, -.4, h)); if (ny < .78) c.lerp(deep, .5); return { col: c }; },
  shape(x, z, h) { const r = Math.hypot(x, z) + noise2(x * .7, z * .7) * .35; const rim = .55 + .35 * smooth(12.6, 15.6, r) * (z < 9 || Math.abs(x) > 5 ? 1 : 0); if (r < 17) h = lerp(rim, h, smooth(15.4, 17, r)); return lerp(-3, h, smooth(4.9, 6.3, r)); },
  land(L) { L.pad(0, 0, 15.5, .7, 2.4).path(0, 14, 0, 44, 2.4, .55, .6); L.pad(0, 43, 5, .6); L.pad(-30, -26, 5, .3).pad(33, -20, 5, .3).pad(-38, 14, 4, .3).pad(36, 20, 4, .3).pad(3, -44, 7, .4); },
  build(L) {
    const R = L.rand, b = L.b;
    // the broken gate it once held: two pillars like stacked bowls, snapped beams, water still running through
    for (const s of [-1, 1]) { const x = s * 8.6, z = -19.5; b.lathe(throwProfile([[2.4, -3], [2.5, 0], [2.0, .8], [2.2, 2.6], [1.7, 3.2], [2.0, 5.4], [1.55, 6.1], [1.8, 8.4], [1.4, 9.2], [2.1, 10], [2.2, 10.6], [0, 11.1]], 46), { m: M4(x, 0, z, 0, 1, s * .02, s * .05), col: 0x7a6658, col2: 0x39393c, rings: 1, glaze: 0xd9cfba, glazeY: [10, 7.4], band: [{ row: BAND.waves, y0: 6.7, y1: 8.0, rep: 3 }], seg: 34, wob: .16 }); L.circle(x, z, 2.4); for (let i = 0; i < 5; i++) b.lump([.5, .35, .5], { m: M4(x + Math.cos(i * 1.3) * 2.2, .9 + i * .5, z + Math.sin(i * 1.3) * 2.2), col: 0x44513f, seed: i }); }
    for (const [y, a, l, r] of [[2.0, .06, 7, -1], [3.9, -.1, 5, -1], [5.8, .05, 3.6, -1], [2.8, .12, 6, 1], [4.9, -.07, 4.2, 1], [7.2, .1, 2.6, 1]]) b.tube([[r * 7, y, -19.5], [r * (7 - l * .5), y + a * 4, -19.6], [r * (7 - l), y + a * 9, -19.2 + a * 4]], t => .52 - t * .1, { col: 0x57463a, col2: 0x3a302a, n: 9, seg: 9, wob: .12, rings: .6 });
    // ribs of the pit: digging terraces, ladles and wheels left behind, giant prints
    for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; if (Math.cos(a) > .87) continue; const r = 16.4 + R.range(-.4, .8), x = Math.sin(a) * r, z = Math.cos(a) * r; b.lump([R.range(1.1, 2), R.range(.8, 2.1), R.range(.9, 1.5)], { m: M4(x, .5, z, a), col: C(0x5c5a5a).clone().multiplyScalar(R.range(.7, 1.15)), col2: 0x2c3034, seed: i * 3, wob: .1 }); L.circle(x, z, 1.25, -2, 3); }
    for (let i = 0; i < 8; i++) { const a = .5 + i * .72; pot(L, Math.sin(a) * 14.6, Math.cos(a) * 14.6, { s: R.range(.5, .8), glaze: R.pick([0xd9cfba, 0x7a2f28, 0x2c4a66]) }); }
    for (const [x, z] of [[-2.8, 37], [2.6, 31], [-2.4, 26], [3, 21], [4.5, 44], [-4.6, 42]]) { reeds(L, x, z, 12, 1.1, 0x5d5a4a); stones(L, x * 1.1, z + 1, 4, 1.1, 0x5b5f66); } for (const [x, z] of [[-7, 34], [8, 26], [-9, 22], [16, 32]]) bowlBoat(L, x, z, { s: R.range(.9, 1.2) });
    // broken moulds of its own hands, huge, half sunk: it was made here
    for (const [x, z, s, ry] of [[-13, 19, 1.6, .7], [14, 22, 1.3, -.8]]) { b.lathe([...throwProfile([[.3, 0], [1.6, .3], [2.2, 1.4], [2.3, 2.3]], 14), [2.05, 2.3], [1.9, 1.4], [1.2, .5], [0, .35]], { m: M4(x, -.9, z, ry, s, .5, .3), col: 0x8a7a66, rings: 1, seg: 28, wob: .1, glaze: 0x7a2f28, glazeY: [2.2, 1.5] }); }
    // the three kilns he lit, far off, burning
    for (const [x, z, h, r] of [[-58, 38, 17, 2.1], [-14, 88, 19, 3], [60, 34, 18, -2.1]]) { L.solo(x, -2.4, z, r, q => bottleKiln(q, { h, r: 4.6, glaze: 0xd9cfba })); L.fx.flame(x, h - 3.2, z, 4.6, { k: 1 }); L.fx.flame(x + Math.sin(r) * 5.4, -1.8, z + Math.cos(r) * 5.4, 5, { k: 1 }); L.upd.push(dt => { if (Math.random() < dt * 2.5) L.fx.puff(x, h - 1, z, 1, 0x6b5a58, { s: 6, life: 4, up: 6, a: .3 }); }); }
    L.lamp('a', -1.7, 27.5); L.breakables([[2.3, 38], [-2.2, 34], [2.1, 24], [-2.2, 18.4], [11, 9], [-11, 9], [12.6, -5], [-12.4, -6]]);
    const g = L.game, B = L.boss = new First(g, 0, 0); let went = false; const refill = []; L.upd.push(dt => { if (B.on) { for (const p of L.pots) if (p.off && Math.hypot(p.x, p.z) < 16) { p.back = (p.back || 14) - dt; if (p.back <= 0 && Math.hypot(p.x - g.player.x, p.z - g.player.z) > 3) { p.off = false; p.c.off = false; p.me.visible = true; p.back = 0; g.fx.puff(p.x, p.y + .4, p.z, 4, 0xb8a894); } } } if (!went && g.mode === 'play' && !g.player.dead && Math.hypot(g.player.x, g.player.z) < 14.2) { went = true; bossIntro(g.story, g, B, L); } });
  },
};
